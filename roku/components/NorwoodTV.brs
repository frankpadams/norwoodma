sub init()
    m.top.backgroundColor = "0x081D32FF"
    m.top.backgroundUri = ""
    m.canvas = m.top.FindNode("canvas")
    m.body = m.top.FindNode("body")
    m.header = m.top.FindNode("header")
    m.footer = m.top.FindNode("footer")
    m.template = m.top.FindNode("template")
    m.timer = m.top.FindNode("tick")
    m.colors = {gold:"0xF3BE37FF", white:"0xFFFFFFFF", soft:"0xE0E9F3FF", navy:"0x081D32FF", line:"0xFFFFFF45"}
    m.snapshot = {}
    m.updated = {}
    m.tasks = {}
    m.nextFetch = {town:0, weather:0, transit:0, alerts:0}
    m.interval = {town:300, weather:300, transit:30, alerts:60}
    m.round = []
    m.triviaSeen = {}
    m.photoSeen = {}
    m.restaurantSeen = {}
    m.fonts = {}
    m.expiry = 0
    m.lastSecond = -1
    m.slide = {kind:"station", seconds:9}
    m.age = CreateObject("roTimespan")
    m.session = CreateObject("roTimespan")
    m.clock = label(m.header, "", 1465, 26, 394, 73, 58, m.colors.gold, true)
    m.clock.horizAlign = "right"
    m.progress = block(m.footer, 0, 1074, 1920, 6, m.colors.gold)
    m.alertGroup = CreateObject("roSGNode", "Group")
    m.alertGroup.clippingRect = [0, 982, 1920, 92]
    m.footer.AppendChild(m.alertGroup)
    block(m.alertGroup, 0, 982, 1920, 92, "0x86262CFF")
    m.ticker = label(m.alertGroup, "", 1920, 985, 0, 84, 38, m.colors.white, true)
    m.alertGroup.visible = false
    m.alertText = ""
    m.weatherHeader = CreateObject("roSGNode", "Group")
    m.header.AppendChild(m.weatherHeader)
    renderWeatherHeader()
    drawSlide()
    m.timer.ObserveField("fire", "tick")
    m.timer.control = "start"
end sub

sub tick()
    elapsed = m.session.TotalMilliseconds() / 1000
    now = utcNow().AsSeconds()
    age = m.age.TotalMilliseconds() / 1000
    if now <> m.lastSecond
        m.lastSecond = now
        m.clock.text = clockText(eastern(now))
        refreshFeeds(elapsed)
        updateAlert(now)
        if now mod 60 = 0 then renderWeatherHeader()
        if m.slide.kind = "transit" and (m.transitDirty = true or now mod 15 = 0) then renderTransitBoard()
    end if
    if age >= m.slide.seconds
        nextSlide()
        age = 0
    end if
    m.progress.width = 1920 * (1 - age / m.slide.seconds)
    if m.alertGroup.visible
        distance = 1920 + m.ticker.boundingRect().width + 80
        moved = (elapsed - m.alertStart) * 155
        m.ticker.translation = [1920 - (moved - Int(moved / distance) * distance), 985]
    end if
    if m.slide.kind = "dinner" then animateDinner(age)
end sub

sub refreshFeeds(elapsed as double)
    for each kind in m.nextFetch
        if elapsed < m.nextFetch[kind]
            continue for
        end if
        prior = m.tasks[kind]
        if prior <> invalid and prior.state = "run"
            continue for
        end if
        if prior <> invalid then prior.UnobserveField("result")
        task = CreateObject("roSGNode", "Feed")
        task.kind = kind
        task.ObserveField("result", "feedArrived")
        m.tasks[kind] = task
        m.nextFetch[kind] = elapsed + m.interval[kind]
        task.control = "run"
    end for
end sub

sub feedArrived(event as object)
    result = event.GetData()
    m.snapshot[result.key] = result.value
    m.updated[result.key] = utcNow().AsSeconds()
    if result.key = "current" or result.key = "backup" then renderWeatherHeader()
    if result.kind = "transit" then m.transitDirty = true
    if result.kind = "alerts" then updateAlert(utcNow().AsSeconds())
end sub

function rows(key as string, fallback = "" as string) as object
    values = m.snapshot[key]
    if values <> invalid then return values
    if fallback <> ""
        values = ParseJson(ReadAsciiFile("pkg:/data/" + fallback + ".json"))
        if values <> invalid
            m.snapshot[key] = values
            return values
        end if
    end if
    return []
end function

function recent(key as string, seconds as integer) as boolean
    stamp = m.updated[key]
    if stamp = invalid then return false
    return utcNow().AsSeconds() - stamp <= seconds
end function

sub nextSlide()
    if m.round.Count() = 0 then buildRound()
    m.slide = m.round.Shift()
    if m.slide.kind = "photo" then m.slide.item = selectUnique(photoPool(), m.photoSeen, "id")
    if m.slide.kind = "trivia" and not m.slide.reveal
        m.question = selectUnique(rows("trivia", "trivia"), m.triviaSeen, "q")
    end if
    drawSlide()
    m.age.Mark()
end sub

sub buildRound()
    groups = []
    groups.Push([{kind:"weather", seconds:20}])
    groups.Push([{kind:"transit", seconds:30}])
    appendPages(groups, "events", upcomingEvents(), 12)
    appendPages(groups, "news", latestNews(), 8)
    appendPages(groups, "giving", activeGiving(), 8)
    groups.Push([{kind:"trivia", seconds:15, reveal:false}, {kind:"trivia", seconds:8, reveal:true}])
    groups.Push([{kind:"dinner", seconds:12}])
    groups.Push([{kind:"station", seconds:8}])
    if m.firstRound <> true
        start = Rnd(groups.Count()) - 1
        for i = 1 to start
            groups.Push(groups.Shift())
        end for
        m.firstRound = true
    end if
    duration = 0
    count = 0
    for g = 0 to groups.Count() - 1
        for each slide in groups[g]
            m.round.Push(slide)
            duration += slide.seconds
            count += 1
        end for
        if (duration >= 60 or count >= 4 or g = groups.Count() - 1) and photoPool().Count() > 0
            m.round.Push({kind:"photo", seconds:8})
            duration = 0
            count = 0
        end if
    end for
end sub

sub appendPages(groups as object, kind as string, items as object, limit as integer)
    if items.Count() = 0 then return
    group = []
    pages = Int((items.Count() + limit - 1) / limit)
    for page = 0 to pages - 1
        batch = []
        for i = Int(page * items.Count() / pages) to Int((page + 1) * items.Count() / pages) - 1
            batch.Push(items[i])
        end for
        group.Push({kind:kind, seconds:25, items:batch})
    end for
    groups.Push(group)
end sub

function selectUnique(pool as object, seen as object, key as string) as dynamic
    if pool.Count() = 0 then return invalid
    fresh = []
    for each item in pool
        id = strOr(item[key], strOr(item.url))
        if id <> "" and not seen.DoesExist(id) then fresh.Push(item)
    end for
    if fresh.Count() = 0
        seen.Clear()
        fresh = pool
    end if
    pick = fresh[Rnd(fresh.Count()) - 1]
    id = strOr(pick[key], strOr(pick.url))
    if id <> "" then seen[id] = true
    return pick
end function

function photoPool() as object
    photos = []
    author = CreateObject("roRegex", "^Frank\s+(P\.?\s+)?Adams$", "i")
    exclude = CreateObject("roRegex", "wikimedia|wikipedia|historical.?society", "i")
    for each photo in rows("photos", "photos")
        url = strOr(photo.url)
        if url <> "" and strOr(photo.title) <> "" and author.IsMatch(strOr(photo.creator).Trim()) and not exclude.IsMatch(url + strOr(photo.source) + strOr(photo.license))
            photos.Push(photo)
        end if
    end for
    return photos
end function

function latestNews() as object
    now = utcNow().AsSeconds()
    headlines = []
    seen = {}
    links = {}
    sourceSuffix = CreateObject("roRegex", " — Latest$", "i")
    promo = CreateObject("roRegex", "sponsored|advertorial|advertisement|paid content|promotional content|affiliate content", "i")
    promoTitle = CreateObject("roRegex", "^\s*\[?(sponsored|advertorial|advertisement|paid partnership|partner content|promoted content)|use (promo|coupon|discount) code|shop now and save|limited.time offer|buy one get one|exclusive discount|book now and save", "i")
    promoSummary = CreateObject("roRegex", "^\s*(this (article|post|content) (is|was) (paid for|sponsored)|paid advertisement|sponsored by|paid partnership with)", "i")
    promoUrl = CreateObject("roRegex", "/(sponsored-content|advertorial|paid-content|advertisements)/", "i")
    for each item in rows("news")
        title = strOr(item.title).Trim()
        stamp = epoch(strOr(item.date))
        if item.localVerified <> true or title = "" or stamp > now or now - stamp > 691200
            continue for
        end if
        if item.sponsored = true or item.isSponsored = true or item.advertisement = true or item.promotional = true
            continue for
        end if
        tags = strOr(item.category) + " " + strOr(item.type) + " " + strOr(item.contentType) + " " + strOr(item.label)
        if item.tags <> invalid then tags += FormatJson(item.tags)
        link = strOr(item.url)
        if promo.IsMatch(tags) or promoTitle.IsMatch(title) or promoSummary.IsMatch(strOr(item.summary)) or promoUrl.IsMatch(link)
            continue for
        end if
        headlines.Push({title:title, stamp:stamp, link:link, detail:sourceSuffix.Replace(strOr(item.source), "") + "  •  " + dateText(stamp)})
    end for
    headlines.SortBy("stamp", "r")
    unique = []
    for each item in headlines
        key = LCase(item.title)
        if seen.DoesExist(key) or (item.link <> "" and links.DoesExist(item.link))
            continue for
        end if
        seen[key] = true
        links[item.link] = true
        unique.Push(item)
    end for
    return unique
end function

function upcomingEvents() as object
    places = CreateObject("roRegex", "^(Norwood Town Hall|Town Hall|Morrill Memorial Library|Norwood High School|Coakley Middle School|Norwood Town Common|Town Common|Norwood Civic Center|Civic Center)$", "i")
    now = utcNow().AsSeconds()
    today = Left(eastern(now).ToISOString(), 10)
    lastDay = Left(eastern(now + 1209600).ToISOString(), 10)
    events = []
    for each item in rows("events")
        if item.start = invalid
            continue for
        end if
        day = strOr(item.start.date)
        venue = strOr(item.venue)
        title = strOr(item.title)
        if day < today or day > lastDay or item.publish_candidate <> true or item.public_access <> "public"
            continue for
        end if
        if strOr(item.town, "Norwood") <> "Norwood" or not places.IsMatch(venue) or Instr(1, LCase(title), "cancel") > 0
            continue for
        end if
        hour = strOr(item.start.time)
        prettyTime = ""
        if hour <> "" and hour <> "00:00"
            stamp = localEpoch(day, hour)
            if day = today and stamp < now - 3600
                continue for
            end if
            prettyTime = clockText(eastern(stamp)) + "  •  "
        end if
        priority = "1"
        if Instr(1, LCase(venue), "common") > 0 then priority = "0"
        events.Push({title:title, day:day, date:dateText(localEpoch(day, "12:00")), detail:prettyTime + venue, order:day + priority + hour})
    end for
    events.SortBy("order")
    return events
end function

function activeGiving() as object
    now = utcNow().AsSeconds()
    today = Left(eastern(now).ToISOString(), 10)
    giving = []
    for each item in rows("giving")
        if (item.endDate <> "" and item.endDate < today) or (item.deadline <> "" and item.deadline < today)
            continue for
        end if
        if item.endDate = today and Len(item.endTime) >= 5 and localEpoch(today, item.endTime) <= now
            continue for
        end if
        priority = "0"
        if item.outOfTown then priority = "1"
        detail = item.date
        if item.organizer <> "" and detail <> "" then detail += "  •  "
        giving.Push({title:item.title, detail:detail+item.organizer, order:priority+strOr(item.endDate,"9999")})
    end for
    giving.SortBy("order")
    return giving
end function

sub updateAlert(now as double)
    messages = []
    if recent("weather", 300)
        response = m.snapshot.weather
        if response.features <> invalid
            for each feature in response.features
                p = feature.properties
                if p = invalid
                    continue for
                end if
                if epoch(strOr(p.expires)) > now and (p.severity = "Severe" or p.severity = "Extreme")
                    messages.Push("NATIONAL WEATHER SERVICE  •  " + strOr(p.headline, strOr(p.event)))
                end if
            end for
        end if
    end if
    if recent("local", 300)
        for each alert in rows("local")
            severity = LCase(strOr(alert.severity))
            if alert.active = true and epoch(strOr(alert.expires)) > now and (severity = "major" or severity = "severe" or severity = "extreme" or severity = "emergency")
                messages.Push(strOr(alert.source, "LOCAL ALERT") + "  •  " + strOr(alert.title) + "  •  " + strOr(alert.summary))
            end if
        end for
    end if
    content = messages.Join("           ◆           ")
    if content <> m.alertText
        m.alertText = content
        m.alertGroup.visible = content <> ""
        m.ticker.text = content
        m.alertStart = m.session.TotalMilliseconds() / 1000
    end if
end sub
