"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __read = (this && this.__read) || function (o, n) {
    var m = typeof Symbol === "function" && o[Symbol.iterator];
    if (!m) return o;
    var i = m.call(o), r, ar = [], e;
    try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
    }
    catch (error) { e = { error: error }; }
    finally {
        try {
            if (r && !r.done && (m = i["return"])) m.call(i);
        }
        finally { if (e) throw e.error; }
    }
    return ar;
};
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
var parseHTML = require("cheerio").load;
var fetchApi = require("@libs/fetch").fetchApi;
var FilterTypes = require("@libs/filterInputs").FilterTypes;
var defaultCover = require("@libs/defaultCover").defaultCover;
var storage = require("@libs/storage").storage;
var SITE = "https://archiveofourown.org/";
var SAFE_RATING_CLASSES = new Set(["rating-general-audience", "rating-teen"]);
var HIDDEN_RATING_CLASSES = new Set([
    "rating-explicit",
    "rating-mature",
    "rating-notrated",
]);
var text = function (value) { return value.replace(/\s+/g, " ").trim(); };
var safeIsoDate = function (value) {
    var normalized = text(value || "");
    if (!normalized)
        return undefined;
    var parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
};
var workPathFrom = function (value) {
    var _a;
    try {
        var url = new URL(value, SITE);
        if (!["archiveofourown.org", "www.archiveofourown.org"].includes(url.hostname)) {
            return undefined;
        }
        var workId = (_a = url.pathname.match(/(?:^|\/)works\/(\d+)(?:\/|$)/)) === null || _a === void 0 ? void 0 : _a[1];
        return workId ? "works/".concat(workId) : undefined;
    }
    catch (_b) {
        return undefined;
    }
};
var chapterPathFrom = function (value) {
    try {
        var url = new URL(value, SITE);
        if (!["archiveofourown.org", "www.archiveofourown.org"].includes(url.hostname)) {
            return undefined;
        }
        var match = url.pathname.match(/(?:^|\/)works\/(\d+)\/chapters\/(\d+)(?:\/|$)/);
        return match ? "works/".concat(match[1], "/chapters/").concat(match[2]) : undefined;
    }
    catch (_a) {
        return undefined;
    }
};
var absoluteAo3Url = function (value) {
    var url = new URL(value, SITE);
    if (!["archiveofourown.org", "www.archiveofourown.org"].includes(url.hostname)) {
        throw new Error("AO3 returned a link outside archiveofourown.org.");
    }
    url.protocol = "https:";
    url.hostname = "archiveofourown.org";
    url.hash = "";
    return url;
};
var addMetadataSection = function (sections, label, value) {
    var normalized = text(value || "");
    if (normalized)
        sections.push("".concat(label, ":\n").concat(normalized));
};
var ArchiveOfOurOwn = /** @class */ (function () {
    function ArchiveOfOurOwn() {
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
    ArchiveOfOurOwn.prototype.allowsAdultContent = function () {
        return storage.get("allowAdultContent") === true;
    };
    ArchiveOfOurOwn.prototype.defaultFilterValue = function (key) {
        var _a;
        return (_a = this.filters[key]) === null || _a === void 0 ? void 0 : _a.value;
    };
    ArchiveOfOurOwn.prototype.filterValue = function (filters, key) {
        var _a, _b;
        return (_b = (_a = filters === null || filters === void 0 ? void 0 : filters[key]) === null || _a === void 0 ? void 0 : _a.value) !== null && _b !== void 0 ? _b : this.defaultFilterValue(key);
    };
    ArchiveOfOurOwn.prototype.fetchDocument = function (value_1) {
        return __awaiter(this, arguments, void 0, function (value, options) {
            var target, execute, request;
            var _this = this;
            if (options === void 0) { options = {}; }
            return __generator(this, function (_a) {
                target = absoluteAo3Url(value);
                if (options.fullWork)
                    target.searchParams.set("view_full_work", "true");
                if (this.allowsAdultContent())
                    target.searchParams.set("view_adult", "true");
                execute = function () { return __awaiter(_this, void 0, void 0, function () {
                    var elapsed, delay, response, body, loaded, pageTitle, challengeDetected, finalUrl, bodyText, redirectedToLogin, restrictedLoginNotice, hasAdultConfirmationLink, hasAdultConfirmationNotice, hasReadableWork, hasReadableWorkList;
                    return __generator(this, function (_a) {
                        switch (_a.label) {
                            case 0:
                                elapsed = Date.now() - this.lastRequestStartedAt;
                                delay = Math.max(0, this.minimumRequestIntervalMs - elapsed);
                                if (!(delay > 0)) return [3 /*break*/, 2];
                                return [4 /*yield*/, new Promise(function (resolve) { return setTimeout(resolve, delay); })];
                            case 1:
                                _a.sent();
                                _a.label = 2;
                            case 2:
                                this.lastRequestStartedAt = Date.now();
                                return [4 /*yield*/, fetchApi(target.toString(), {
                                        headers: {
                                            Accept: "text/html,application/xhtml+xml",
                                        },
                                    })];
                            case 3:
                                response = _a.sent();
                                if (response.status === 429) {
                                    throw new Error("AO3 is rate-limiting requests. Wait a few minutes before retrying.");
                                }
                                return [4 /*yield*/, response.text()];
                            case 4:
                                body = _a.sent();
                                loaded = parseHTML(body);
                                pageTitle = text(loaded("title").first().text());
                                challengeDetected = body.includes("cf-chl-") ||
                                    /just a moment|attention required/i.test(pageTitle);
                                if (challengeDetected) {
                                    throw new Error("AO3 requested browser verification. Open AO3 in Web View, then retry.");
                                }
                                if (response.status === 525) {
                                    throw new Error("AO3’s Cloudflare connection is temporarily failing (525). The site must recover before the source can load.");
                                }
                                if ([502, 503, 504].includes(response.status)) {
                                    throw new Error("AO3 is temporarily unavailable (".concat(response.status, "). Try again later."));
                                }
                                finalUrl = new URL(response.url || target.toString(), SITE);
                                bodyText = text(loaded("body").text());
                                redirectedToLogin = finalUrl.pathname.startsWith("/users/login");
                                restrictedLoginNotice = loaded("li.work, div.work, #chapters").length === 0 &&
                                    /only available to registered users|log in to access|must be logged in to access/i.test(bodyText);
                                if (redirectedToLogin || restrictedLoginNotice) {
                                    throw new Error("This AO3 work is available only to signed-in users. Public works are supported in this version.");
                                }
                                if (response.status === 401 || response.status === 403) {
                                    throw new Error("AO3 or Cloudflare rejected the request (".concat(response.status, "). Open AO3 in Web View, then retry."));
                                }
                                if (!response.ok) {
                                    throw new Error("AO3 request failed (".concat(response.status, ")."));
                                }
                                hasAdultConfirmationLink = loaded('a[href*="view_adult=true"]').length > 0;
                                hasAdultConfirmationNotice = loaded(".caution.notice").length > 0 ||
                                    /proceed to adult content/i.test(pageTitle);
                                hasReadableWork = loaded("div.work, #chapters").length > 0;
                                hasReadableWorkList = loaded('li.work h4.heading a[href*="/works/"]').length > 0;
                                if (hasAdultConfirmationLink &&
                                    hasAdultConfirmationNotice &&
                                    !hasReadableWork &&
                                    !hasReadableWorkList) {
                                    throw new Error("This work needs AO3 adult-content confirmation. Enable adult works in this source’s settings, then retry.");
                                }
                                return [2 /*return*/, { body: body, loaded: loaded, url: target.toString() }];
                        }
                    });
                }); };
                request = this.requestChain.then(execute, execute);
                this.requestChain = request.then(function () { return undefined; }, function () { return undefined; });
                return [2 /*return*/, request];
            });
        });
    };
    ArchiveOfOurOwn.prototype.itemRatingClasses = function (loaded, element) {
        var _a;
        return new Set(((_a = loaded(element)
            .find(".required-tags .rating")
            .first()
            .attr("class")) === null || _a === void 0 ? void 0 : _a.split(/\s+/).filter(Boolean)) || []);
    };
    ArchiveOfOurOwn.prototype.parseNovels = function (loaded, options) {
        var _this = this;
        var _a;
        if (options === void 0) { options = {}; }
        var novels = [];
        var seenPaths = new Set();
        var allowAdult = (_a = options.allowAdult) !== null && _a !== void 0 ? _a : this.allowsAdultContent();
        loaded("li.work").each(function (_, element) {
            var item = loaded(element);
            if (item.find('img[alt="(Restricted)"]').length > 0)
                return;
            var ratingClasses = _this.itemRatingClasses(loaded, element);
            if (!allowAdult &&
                __spreadArray([], __read(HIDDEN_RATING_CLASSES), false).some(function (className) {
                    return ratingClasses.has(className);
                })) {
                return;
            }
            if (options.safeRatingsOnly &&
                !__spreadArray([], __read(SAFE_RATING_CLASSES), false).some(function (className) {
                    return ratingClasses.has(className);
                })) {
                return;
            }
            var titleLink = item.find('h4.heading > a[href*="/works/"]').first();
            var path = workPathFrom(titleLink.attr("href") || "");
            var name = text(titleLink.text());
            if (!path || !name || seenPaths.has(path))
                return;
            seenPaths.add(path);
            novels.push({ name: name, path: path, cover: defaultCover });
        });
        return novels;
    };
    ArchiveOfOurOwn.prototype.buildSearchUrl = function (page, filters, searchTerm) {
        var _this = this;
        var params = new URLSearchParams({
            commit: "Search",
            page: Math.max(1, Number(page) || 1).toString(),
            "work_search[sort_column]": String(this.filterValue(filters, "sort") || "kudos_count"),
            "work_search[sort_direction]": String(this.filterValue(filters, "sortDirection") || "desc"),
        });
        var parameterMap = [
            ["language", "work_search[language_id]"],
            ["author", "work_search[creators]"],
            ["fandoms", "work_search[fandom_names]"],
            ["relationships", "work_search[relationship_names]"],
            ["characters", "work_search[character_names]"],
            ["additionalTags", "work_search[freeform_names]"],
            ["wordCount", "work_search[word_count]"],
            ["completion", "work_search[complete]"],
        ];
        parameterMap.forEach(function (_a) {
            var _b = __read(_a, 2), filterKey = _b[0], parameter = _b[1];
            var value = String(_this.filterValue(filters, filterKey) || "").trim();
            if (value)
                params.set(parameter, value);
        });
        var rating = String(this.filterValue(filters, "rating") || "safe");
        if (!["safe", "all"].includes(rating)) {
            if (["9", "12", "13"].includes(rating) && !this.allowsAdultContent()) {
                throw new Error("Enable adult works in this source’s settings before selecting this rating.");
            }
            params.set("work_search[rating_ids]", rating);
        }
        if (this.filterValue(filters, "singleChapter") === true) {
            params.set("work_search[single_chapter]", "1");
        }
        if (searchTerm)
            params.set("work_search[query]", searchTerm);
        return new URL("works/search?".concat(params.toString()), SITE).toString();
    };
    ArchiveOfOurOwn.prototype.popularNovels = function (page_1) {
        return __awaiter(this, arguments, void 0, function (page, options) {
            var filters, requestedSort, effectiveFilters, rating, loaded;
            if (options === void 0) { options = {}; }
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        filters = options.filters;
                        requestedSort = options.showLatestNovels ? "revised_at" : undefined;
                        effectiveFilters = requestedSort
                            ? __assign(__assign({}, filters), { sort: __assign(__assign({}, ((filters === null || filters === void 0 ? void 0 : filters.sort) || {})), { value: requestedSort }), sortDirection: __assign(__assign({}, ((filters === null || filters === void 0 ? void 0 : filters.sortDirection) || {})), { value: "desc" }) }) : filters;
                        rating = String(this.filterValue(effectiveFilters, "rating") || "safe");
                        return [4 /*yield*/, this.fetchDocument(this.buildSearchUrl(page, effectiveFilters))];
                    case 1:
                        loaded = (_a.sent()).loaded;
                        return [2 /*return*/, this.parseNovels(loaded, {
                                safeRatingsOnly: rating === "safe",
                                allowAdult: this.allowsAdultContent(),
                            })];
                }
            });
        });
    };
    ArchiveOfOurOwn.prototype.directWorkItem = function (searchTerm) {
        var normalizedTerm = searchTerm.trim();
        var numericPath = /^\d+$/.test(normalizedTerm)
            ? "works/".concat(normalizedTerm)
            : workPathFrom(normalizedTerm);
        if (!numericPath)
            return undefined;
        return {
            name: "AO3 work ".concat(numericPath.split("/")[1]),
            path: numericPath,
            cover: defaultCover,
        };
    };
    ArchiveOfOurOwn.prototype.searchNovels = function (searchTerm, page) {
        return __awaiter(this, void 0, void 0, function () {
            var directItem, searchFilters, loaded;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        directItem = this.directWorkItem(searchTerm);
                        if (directItem)
                            return [2 /*return*/, Number(page) === 1 ? [directItem] : []];
                        searchFilters = {
                            sort: { value: "_score" },
                            sortDirection: { value: "desc" },
                            rating: { value: this.allowsAdultContent() ? "all" : "safe" },
                            language: { value: "en" },
                        };
                        return [4 /*yield*/, this.fetchDocument(this.buildSearchUrl(page, searchFilters, searchTerm.trim()))];
                    case 1:
                        loaded = (_a.sent()).loaded;
                        return [2 /*return*/, this.parseNovels(loaded, {
                                safeRatingsOnly: !this.allowsAdultContent(),
                                allowAdult: this.allowsAdultContent(),
                            })];
                }
            });
        });
    };
    ArchiveOfOurOwn.prototype.extractTagList = function (loaded, selector) {
        return loaded(selector)
            .map(function (_, element) { return text(loaded(element).text()); })
            .get()
            .filter(Boolean)
            .join(", ");
    };
    ArchiveOfOurOwn.prototype.extractStats = function (loaded) {
        var pairs = [];
        loaded("dd.stats dl.stats > dt").each(function (_, element) {
            var label = text(loaded(element).text()).replace(/:$/, "");
            var value = text(loaded(element).next("dd").text());
            if (label && value)
                pairs.push("".concat(label, ": ").concat(value));
        });
        return pairs.join(" · ");
    };
    ArchiveOfOurOwn.prototype.completionStatus = function (loaded) {
        var statusLabel = text(loaded("dd.stats dt.status").first().text());
        if (/completed/i.test(statusLabel))
            return "Completed";
        if (/updated/i.test(statusLabel))
            return "Ongoing";
        var chapterCount = text(loaded("dd.stats dd.chapters").first().text()).match(/([\d,]+)\s*\/\s*([\d,?]+)/);
        if (!chapterCount || chapterCount[2] === "?")
            return "Ongoing";
        var current = Number(chapterCount[1].replace(/,/g, ""));
        var expected = Number(chapterCount[2].replace(/,/g, ""));
        return current >= expected ? "Completed" : "Ongoing";
    };
    ArchiveOfOurOwn.prototype.parseNovelDocument = function (loaded, novelPath) {
        var normalizedPath = workPathFrom(novelPath);
        if (!normalizedPath)
            throw new Error("The AO3 work URL is invalid.");
        var name = text(loaded("div.work h2.title, h2.title.heading").first().text());
        if (!name) {
            throw new Error("AO3 did not return a readable public work.");
        }
        var summary = text(loaded("div.work .preface .summary blockquote.userstuff").first().text());
        var fandoms = this.extractTagList(loaded, "dd.fandom.tags a.tag");
        var rating = this.extractTagList(loaded, "dd.rating.tags a.tag");
        var warnings = this.extractTagList(loaded, "dd.warning.tags a.tag");
        var categories = this.extractTagList(loaded, "dd.category.tags a.tag");
        var freeforms = this.extractTagList(loaded, "dd.freeform.tags a.tag");
        var series = this.extractTagList(loaded, "dd.series a");
        var relationships = this.extractTagList(loaded, "dd.relationship.tags a.tag");
        var characters = this.extractTagList(loaded, "dd.character.tags a.tag");
        var stats = this.extractStats(loaded);
        var language = text(loaded("dd.language").first().text());
        var sections = [];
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
        var chapters = [];
        var seenChapterPaths = new Set();
        loaded("#chapters > .chapter").each(function (index, element) {
            var heading = loaded(element).find("h3.title").first();
            var link = heading.find('a[href*="/chapters/"]').first();
            var path = chapterPathFrom(link.attr("href") || "");
            if (!path || seenChapterPaths.has(path))
                return;
            seenChapterPaths.add(path);
            chapters.push({
                name: text(heading.text()) || "Chapter ".concat(index + 1),
                path: path,
                chapterNumber: index + 1,
            });
        });
        if (chapters.length === 0 && loaded("#chapters .userstuff").length > 0) {
            chapters.push({
                name: name,
                path: normalizedPath,
                chapterNumber: 1,
                releaseTime: safeIsoDate(loaded("dd.stats dd.published").first().text()),
            });
        }
        if (chapters.length === 0) {
            throw new Error("AO3 returned the work, but no readable chapters were found.");
        }
        return {
            name: name,
            path: normalizedPath,
            cover: defaultCover,
            author: this.extractTagList(loaded, 'a[rel="author"]') || "Anonymous",
            genres: [freeforms, fandoms].filter(Boolean).join(", "),
            summary: sections.join("\n\n"),
            status: this.completionStatus(loaded),
            chapters: chapters,
        };
    };
    ArchiveOfOurOwn.prototype.parseNovel = function (novelPath) {
        return __awaiter(this, void 0, void 0, function () {
            var normalizedPath, loaded;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        normalizedPath = workPathFrom(novelPath);
                        if (!normalizedPath)
                            throw new Error("The AO3 work URL is invalid.");
                        return [4 /*yield*/, this.fetchDocument(normalizedPath, {
                                fullWork: true,
                            })];
                    case 1:
                        loaded = (_a.sent()).loaded;
                        return [2 /*return*/, this.parseNovelDocument(loaded, normalizedPath)];
                }
            });
        });
    };
    ArchiveOfOurOwn.prototype.sanitizeChapterLinks = function (loaded, chapter) {
        chapter
            .find("script, style, form, button, input, textarea, select")
            .remove();
        chapter.find("*").each(function (_, element) {
            var node = loaded(element);
            Object.keys(element.attribs || {}).forEach(function (attribute) {
                if (/^on/i.test(attribute))
                    node.removeAttr(attribute);
            });
        });
        chapter.find("img[src]").each(function (_, element) {
            var image = loaded(element);
            try {
                image.attr("src", new URL(image.attr("src"), SITE).toString());
            }
            catch (_a) {
                image.removeAttr("src");
            }
        });
        chapter.find("a[href]").each(function (_, element) {
            var link = loaded(element);
            var href = link.attr("href");
            if (!href || href.startsWith("#"))
                return;
            try {
                var url = new URL(href, SITE);
                if (url.protocol === "http:" || url.protocol === "https:") {
                    link.attr("href", url.toString());
                }
                else {
                    link.removeAttr("href");
                }
            }
            catch (_a) {
                link.removeAttr("href");
            }
        });
    };
    ArchiveOfOurOwn.prototype.parseChapterDocument = function (loaded) {
        var _a;
        var chapter = loaded("#chapters > .chapter").first().clone();
        if (chapter.length === 0) {
            chapter = loaded("#chapters").first().clone();
        }
        if (chapter.length === 0) {
            throw new Error("AO3 did not return readable chapter text.");
        }
        chapter.find("h3.landmark.heading").remove();
        this.sanitizeChapterLinks(loaded, chapter);
        var chapterHtml = (_a = chapter.html()) === null || _a === void 0 ? void 0 : _a.trim();
        if (!chapterHtml) {
            throw new Error("AO3 returned an empty chapter.");
        }
        return chapterHtml;
    };
    ArchiveOfOurOwn.prototype.parseChapter = function (chapterPath) {
        return __awaiter(this, void 0, void 0, function () {
            var normalizedChapterPath, loaded;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        normalizedChapterPath = chapterPathFrom(chapterPath) || workPathFrom(chapterPath);
                        if (!normalizedChapterPath)
                            throw new Error("The AO3 chapter URL is invalid.");
                        return [4 /*yield*/, this.fetchDocument(normalizedChapterPath)];
                    case 1:
                        loaded = (_a.sent()).loaded;
                        return [2 /*return*/, this.parseChapterDocument(loaded)];
                }
            });
        });
    };
    ArchiveOfOurOwn.prototype.resolveUrl = function (path) {
        return absoluteAo3Url(path).toString();
    };
    return ArchiveOfOurOwn;
}());
exports.default = new ArchiveOfOurOwn();
