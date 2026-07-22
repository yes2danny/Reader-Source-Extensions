"use strict";

const { load: parseHTML } = require("cheerio");
const { fetchApi } = require("@libs/fetch");
const { FilterTypes } = require("@libs/filterInputs");
const { defaultCover } = require("@libs/defaultCover");
const { storage } = require("@libs/storage");

const SITE = "https://archiveofourown.org/";
const SAFE_RATING_CLASSES = new Set(["rating-general-audience", "rating-teen"]);
const HIDDEN_RATING_CLASSES = new Set([
  "rating-explicit",
  "rating-mature",
  "rating-notrated",
]);

const text = (value) => value.replace(/\s+/g, " ").trim();

const safeIsoDate = (value) => {
  const normalized = text(value || "");
  if (!normalized) return undefined;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
};

const workPathFrom = (value) => {
  try {
    const url = new URL(value, SITE);
    if (
      !["archiveofourown.org", "www.archiveofourown.org"].includes(url.hostname)
    ) {
      return undefined;
    }
    const workId = url.pathname.match(/(?:^|\/)works\/(\d+)(?:\/|$)/)?.[1];
    return workId ? `works/${workId}` : undefined;
  } catch {
    return undefined;
  }
};

const chapterPathFrom = (value) => {
  try {
    const url = new URL(value, SITE);
    if (
      !["archiveofourown.org", "www.archiveofourown.org"].includes(url.hostname)
    ) {
      return undefined;
    }
    const match = url.pathname.match(
      /(?:^|\/)works\/(\d+)\/chapters\/(\d+)(?:\/|$)/
    );
    return match ? `works/${match[1]}/chapters/${match[2]}` : undefined;
  } catch {
    return undefined;
  }
};

const absoluteAo3Url = (value) => {
  const url = new URL(value, SITE);
  if (
    !["archiveofourown.org", "www.archiveofourown.org"].includes(url.hostname)
  ) {
    throw new Error("AO3 returned a link outside archiveofourown.org.");
  }
  url.protocol = "https:";
  url.hostname = "archiveofourown.org";
  url.hash = "";
  return url;
};

const addMetadataSection = (sections, label, value) => {
  const normalized = text(value || "");
  if (normalized) sections.push(`${label}:\n${normalized}`);
};

class ArchiveOfOurOwn {
  constructor() {
    this.id = "archiveofourown_lnheaven";
    this.name = "Archive of Our Own (AO3)";
    this.version = "0.1.3";
    this.site = SITE;
    this.minimumRequestIntervalMs = 1500;
    this.lastRequestStartedAt = 0;
    this.requestChain = Promise.resolve();
    this.imageRequestInit = {
      headers: {
        Referer: SITE,
      },
    };
    this.pluginSettings = {
      allowAdultContent: {
        value: false,
        label: "Allow Mature, Explicit, and Not Rated works",
        type: "Switch",
      },
    };
    this.filters = {
      sort: {
        value: "kudos_count",
        label: "Sort by",
        options: [
          { label: "Kudos", value: "kudos_count" },
          { label: "Bookmarks", value: "bookmarks_count" },
          { label: "Hits", value: "hits" },
          { label: "Comments", value: "comments_count" },
          { label: "Date Updated", value: "revised_at" },
          { label: "Date Posted", value: "created_at" },
          { label: "Word Count", value: "word_count" },
          { label: "Title", value: "title_to_sort_on" },
          { label: "Author", value: "authors_to_sort_on" },
        ],
        type: FilterTypes.Picker,
      },
      sortDirection: {
        value: "desc",
        label: "Sort direction",
        options: [
          { label: "Descending", value: "desc" },
          { label: "Ascending", value: "asc" },
        ],
        type: FilterTypes.Picker,
      },
      rating: {
        value: "safe",
        label: "Rating",
        options: [
          { label: "General + Teen", value: "safe" },
          { label: "General Audiences", value: "10" },
          { label: "Teen And Up Audiences", value: "11" },
          { label: "Mature", value: "12" },
          { label: "Explicit", value: "13" },
          { label: "Not Rated", value: "9" },
          { label: "All ratings", value: "all" },
        ],
        type: FilterTypes.Picker,
      },
      completion: {
        value: "",
        label: "Completion status",
        options: [
          { label: "All works", value: "" },
          { label: "Complete only", value: "T" },
          { label: "In progress only", value: "F" },
        ],
        type: FilterTypes.Picker,
      },
      language: {
        value: "en",
        label: "Language code (blank for any)",
        type: FilterTypes.TextInput,
      },
      author: {
        value: "",
        label: "Author",
        type: FilterTypes.TextInput,
      },
      fandoms: {
        value: "",
        label: "Fandoms",
        type: FilterTypes.TextInput,
      },
      relationships: {
        value: "",
        label: "Relationships",
        type: FilterTypes.TextInput,
      },
      characters: {
        value: "",
        label: "Characters",
        type: FilterTypes.TextInput,
      },
      additionalTags: {
        value: "",
        label: "Additional tags",
        type: FilterTypes.TextInput,
      },
      wordCount: {
        value: "",
        label: "Word count (example: 1000-50000)",
        type: FilterTypes.TextInput,
      },
      singleChapter: {
        value: false,
        label: "Single-chapter works only",
        type: FilterTypes.Switch,
      },
    };
  }

  allowsAdultContent() {
    return storage.get("allowAdultContent") === true;
  }

  defaultFilterValue(key) {
    return this.filters[key]?.value;
  }

  filterValue(filters, key) {
    return filters?.[key]?.value ?? this.defaultFilterValue(key);
  }

  async fetchDocument(value, options = {}) {
    const target = absoluteAo3Url(value);
    if (options.fullWork) target.searchParams.set("view_full_work", "true");
    if (this.allowsAdultContent())
      target.searchParams.set("view_adult", "true");

    const execute = async () => {
      const elapsed = Date.now() - this.lastRequestStartedAt;
      const delay = Math.max(0, this.minimumRequestIntervalMs - elapsed);
      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      this.lastRequestStartedAt = Date.now();

      const response = await fetchApi(target.toString(), {
        headers: {
          Accept: "text/html,application/xhtml+xml",
        },
      });

      if (response.status === 429) {
        throw new Error(
          "AO3 is rate-limiting requests. Wait a few minutes before retrying."
        );
      }

      const body = await response.text();
      const loaded = parseHTML(body);
      const pageTitle = text(loaded("title").first().text());
      const challengeDetected =
        body.includes("cf-chl-") ||
        /just a moment|attention required/i.test(pageTitle);
      if (challengeDetected) {
        throw new Error(
          "AO3 requested browser verification. Open AO3 in Web View, then retry."
        );
      }
      if (response.status === 525) {
        throw new Error(
          "AO3’s Cloudflare connection is temporarily failing (525). The site must recover before the source can load."
        );
      }
      if ([502, 503, 504].includes(response.status)) {
        throw new Error(
          `AO3 is temporarily unavailable (${response.status}). Try again later.`
        );
      }
      const finalUrl = new URL(response.url || target.toString(), SITE);
      const bodyText = text(loaded("body").text());
      const redirectedToLogin = finalUrl.pathname.startsWith("/users/login");
      const restrictedLoginNotice =
        loaded("li.work, div.work, #chapters").length === 0 &&
        /only available to registered users|log in to access|must be logged in to access/i.test(
          bodyText
        );
      if (redirectedToLogin || restrictedLoginNotice) {
        throw new Error(
          "This AO3 work is available only to signed-in users. Public works are supported in this version."
        );
      }
      if (response.status === 401 || response.status === 403) {
        throw new Error(
          `AO3 or Cloudflare rejected the request (${response.status}). Open AO3 in Web View, then retry.`
        );
      }
      if (!response.ok) {
        throw new Error(`AO3 request failed (${response.status}).`);
      }
      const hasAdultConfirmationLink =
        loaded('a[href*="view_adult=true"]').length > 0;
      const hasAdultConfirmationNotice =
        loaded(".caution.notice").length > 0 ||
        /proceed to adult content/i.test(pageTitle);
      const hasReadableWork = loaded("div.work, #chapters").length > 0;
      const hasReadableWorkList =
        loaded('li.work h4.heading a[href*="/works/"]').length > 0;
      if (
        hasAdultConfirmationLink &&
        hasAdultConfirmationNotice &&
        !hasReadableWork &&
        !hasReadableWorkList
      ) {
        throw new Error(
          "This work needs AO3 adult-content confirmation. Enable adult works in this source’s settings, then retry."
        );
      }
      return { body, loaded, url: target.toString() };
    };

    const request = this.requestChain.then(execute, execute);
    this.requestChain = request.then(
      () => undefined,
      () => undefined
    );
    return request;
  }

  itemRatingClasses(loaded, element) {
    return new Set(
      loaded(element)
        .find(".required-tags .rating")
        .first()
        .attr("class")
        ?.split(/\s+/)
        .filter(Boolean) || []
    );
  }

  parseNovels(loaded, options = {}) {
    const novels = [];
    const seenPaths = new Set();
    const allowAdult = options.allowAdult ?? this.allowsAdultContent();

    loaded("li.work").each((_, element) => {
      const item = loaded(element);
      if (item.find('img[alt="(Restricted)"]').length > 0) return;

      const ratingClasses = this.itemRatingClasses(loaded, element);
      if (
        !allowAdult &&
        [...HIDDEN_RATING_CLASSES].some((className) =>
          ratingClasses.has(className)
        )
      ) {
        return;
      }
      if (
        options.safeRatingsOnly &&
        ![...SAFE_RATING_CLASSES].some((className) =>
          ratingClasses.has(className)
        )
      ) {
        return;
      }

      const titleLink = item.find('h4.heading > a[href*="/works/"]').first();
      const path = workPathFrom(titleLink.attr("href") || "");
      const name = text(titleLink.text());
      if (!path || !name || seenPaths.has(path)) return;

      seenPaths.add(path);
      novels.push({ name, path, cover: defaultCover });
    });
    return novels;
  }

  buildSearchUrl(page, filters, searchTerm) {
    const params = new URLSearchParams({
      commit: "Search",
      page: Math.max(1, Number(page) || 1).toString(),
      "work_search[sort_column]": String(
        this.filterValue(filters, "sort") || "kudos_count"
      ),
      "work_search[sort_direction]": String(
        this.filterValue(filters, "sortDirection") || "desc"
      ),
    });

    const parameterMap = [
      ["language", "work_search[language_id]"],
      ["author", "work_search[creators]"],
      ["fandoms", "work_search[fandom_names]"],
      ["relationships", "work_search[relationship_names]"],
      ["characters", "work_search[character_names]"],
      ["additionalTags", "work_search[freeform_names]"],
      ["wordCount", "work_search[word_count]"],
      ["completion", "work_search[complete]"],
    ];
    parameterMap.forEach(([filterKey, parameter]) => {
      const value = String(this.filterValue(filters, filterKey) || "").trim();
      if (value) params.set(parameter, value);
    });

    const rating = String(this.filterValue(filters, "rating") || "safe");
    if (!["safe", "all"].includes(rating)) {
      if (["9", "12", "13"].includes(rating) && !this.allowsAdultContent()) {
        throw new Error(
          "Enable adult works in this source’s settings before selecting this rating."
        );
      }
      params.set("work_search[rating_ids]", rating);
    }
    if (this.filterValue(filters, "singleChapter") === true) {
      params.set("work_search[single_chapter]", "1");
    }
    if (searchTerm) params.set("work_search[query]", searchTerm);

    return new URL(`works/search?${params.toString()}`, SITE).toString();
  }

  async popularNovels(page, options = {}) {
    const filters = options.filters;
    const requestedSort = options.showLatestNovels ? "revised_at" : undefined;
    const effectiveFilters = requestedSort
      ? {
          ...filters,
          sort: { ...(filters?.sort || {}), value: requestedSort },
          sortDirection: {
            ...(filters?.sortDirection || {}),
            value: "desc",
          },
        }
      : filters;
    const rating = String(
      this.filterValue(effectiveFilters, "rating") || "safe"
    );
    const { loaded } = await this.fetchDocument(
      this.buildSearchUrl(page, effectiveFilters)
    );
    return this.parseNovels(loaded, {
      safeRatingsOnly: rating === "safe",
      allowAdult: this.allowsAdultContent(),
    });
  }

  directWorkItem(searchTerm) {
    const normalizedTerm = searchTerm.trim();
    const numericPath = /^\d+$/.test(normalizedTerm)
      ? `works/${normalizedTerm}`
      : workPathFrom(normalizedTerm);
    if (!numericPath) return undefined;
    return {
      name: `AO3 work ${numericPath.split("/")[1]}`,
      path: numericPath,
      cover: defaultCover,
    };
  }

  async searchNovels(searchTerm, page) {
    const directItem = this.directWorkItem(searchTerm);
    if (directItem) return Number(page) === 1 ? [directItem] : [];

    const searchFilters = {
      sort: { value: "_score" },
      sortDirection: { value: "desc" },
      rating: { value: this.allowsAdultContent() ? "all" : "safe" },
      language: { value: "en" },
    };
    const { loaded } = await this.fetchDocument(
      this.buildSearchUrl(page, searchFilters, searchTerm.trim())
    );
    return this.parseNovels(loaded, {
      safeRatingsOnly: !this.allowsAdultContent(),
      allowAdult: this.allowsAdultContent(),
    });
  }

  extractTagList(loaded, selector) {
    return loaded(selector)
      .map((_, element) => text(loaded(element).text()))
      .get()
      .filter(Boolean)
      .join(", ");
  }

  extractStats(loaded) {
    const pairs = [];
    loaded("dd.stats dl.stats > dt").each((_, element) => {
      const label = text(loaded(element).text()).replace(/:$/, "");
      const value = text(loaded(element).next("dd").text());
      if (label && value) pairs.push(`${label}: ${value}`);
    });
    return pairs.join(" · ");
  }

  completionStatus(loaded) {
    const statusLabel = text(loaded("dd.stats dt.status").first().text());
    if (/completed/i.test(statusLabel)) return "Completed";
    if (/updated/i.test(statusLabel)) return "Ongoing";

    const chapterCount = text(
      loaded("dd.stats dd.chapters").first().text()
    ).match(/([\d,]+)\s*\/\s*([\d,?]+)/);
    if (!chapterCount || chapterCount[2] === "?") return "Ongoing";
    const current = Number(chapterCount[1].replace(/,/g, ""));
    const expected = Number(chapterCount[2].replace(/,/g, ""));
    return current >= expected ? "Completed" : "Ongoing";
  }

  parseNovelDocument(loaded, novelPath) {
    const normalizedPath = workPathFrom(novelPath);
    if (!normalizedPath) throw new Error("The AO3 work URL is invalid.");

    const name = text(
      loaded("div.work h2.title, h2.title.heading").first().text()
    );
    if (!name) {
      throw new Error("AO3 did not return a readable public work.");
    }

    const summary = text(
      loaded("div.work .preface .summary blockquote.userstuff").first().text()
    );
    const fandoms = this.extractTagList(loaded, "dd.fandom.tags a.tag");
    const rating = this.extractTagList(loaded, "dd.rating.tags a.tag");
    const warnings = this.extractTagList(loaded, "dd.warning.tags a.tag");
    const categories = this.extractTagList(loaded, "dd.category.tags a.tag");
    const freeforms = this.extractTagList(loaded, "dd.freeform.tags a.tag");
    const series = this.extractTagList(loaded, "dd.series a");
    const relationships = this.extractTagList(
      loaded,
      "dd.relationship.tags a.tag"
    );
    const characters = this.extractTagList(loaded, "dd.character.tags a.tag");
    const stats = this.extractStats(loaded);
    const language = text(loaded("dd.language").first().text());
    const sections = [];
    addMetadataSection(sections, "Summary", summary);
    addMetadataSection(sections, "Fandoms", fandoms);
    addMetadataSection(sections, "Rating", rating);
    addMetadataSection(sections, "Warnings", warnings);
    addMetadataSection(sections, "Categories", categories);
    addMetadataSection(sections, "Series", series);
    addMetadataSection(sections, "Relationships", relationships);
    addMetadataSection(sections, "Characters", characters);
    addMetadataSection(sections, "Language", language);
    addMetadataSection(sections, "Stats", stats);

    const chapters = [];
    const seenChapterPaths = new Set();
    loaded("#chapters > .chapter").each((index, element) => {
      const heading = loaded(element).find("h3.title").first();
      const link = heading.find('a[href*="/chapters/"]').first();
      const path = chapterPathFrom(link.attr("href") || "");
      if (!path || seenChapterPaths.has(path)) return;
      seenChapterPaths.add(path);
      chapters.push({
        name: text(heading.text()) || `Chapter ${index + 1}`,
        path,
        chapterNumber: index + 1,
      });
    });

    if (chapters.length === 0 && loaded("#chapters .userstuff").length > 0) {
      chapters.push({
        name,
        path: normalizedPath,
        chapterNumber: 1,
        releaseTime: safeIsoDate(
          loaded("dd.stats dd.published").first().text()
        ),
      });
    }
    if (chapters.length === 0) {
      throw new Error(
        "AO3 returned the work, but no readable chapters were found."
      );
    }

    return {
      name,
      path: normalizedPath,
      cover: defaultCover,
      author: this.extractTagList(loaded, 'a[rel="author"]') || "Anonymous",
      genres: [freeforms, fandoms].filter(Boolean).join(", "),
      summary: sections.join("\n\n"),
      status: this.completionStatus(loaded),
      chapters,
    };
  }

  async parseNovel(novelPath) {
    const normalizedPath = workPathFrom(novelPath);
    if (!normalizedPath) throw new Error("The AO3 work URL is invalid.");
    const { loaded } = await this.fetchDocument(normalizedPath, {
      fullWork: true,
    });
    return this.parseNovelDocument(loaded, normalizedPath);
  }

  sanitizeChapterLinks(loaded, chapter) {
    chapter
      .find("script, style, form, button, input, textarea, select")
      .remove();
    chapter.find("*").each((_, element) => {
      const node = loaded(element);
      Object.keys(element.attribs || {}).forEach((attribute) => {
        if (/^on/i.test(attribute)) node.removeAttr(attribute);
      });
    });
    chapter.find("img[src]").each((_, element) => {
      const image = loaded(element);
      try {
        image.attr("src", new URL(image.attr("src"), SITE).toString());
      } catch {
        image.removeAttr("src");
      }
    });
    chapter.find("a[href]").each((_, element) => {
      const link = loaded(element);
      const href = link.attr("href");
      if (!href || href.startsWith("#")) return;
      try {
        const url = new URL(href, SITE);
        if (url.protocol === "http:" || url.protocol === "https:") {
          link.attr("href", url.toString());
        } else {
          link.removeAttr("href");
        }
      } catch {
        link.removeAttr("href");
      }
    });
  }

  parseChapterDocument(loaded) {
    let chapter = loaded("#chapters > .chapter").first().clone();
    if (chapter.length === 0) {
      chapter = loaded("#chapters").first().clone();
    }
    if (chapter.length === 0) {
      throw new Error("AO3 did not return readable chapter text.");
    }

    chapter.find("h3.landmark.heading").remove();
    this.sanitizeChapterLinks(loaded, chapter);
    const chapterHtml = chapter.html()?.trim();
    if (!chapterHtml) {
      throw new Error("AO3 returned an empty chapter.");
    }
    return chapterHtml;
  }

  async parseChapter(chapterPath) {
    const normalizedChapterPath =
      chapterPathFrom(chapterPath) || workPathFrom(chapterPath);
    if (!normalizedChapterPath)
      throw new Error("The AO3 chapter URL is invalid.");
    const { loaded } = await this.fetchDocument(normalizedChapterPath);
    return this.parseChapterDocument(loaded);
  }

  resolveUrl(path) {
    return absoluteAo3Url(path).toString();
  }
}

exports.default = new ArchiveOfOurOwn();
