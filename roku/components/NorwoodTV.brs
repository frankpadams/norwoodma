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
    m.bundledSchedules = ParseJson(ReadAsciiFile("pkg:/data/rail-schedules.json"))
    m.updated = {}
    m.tasks = {}
    m.nextFetch = {town:0, weather:0, transit:0, railschedule:0, alerts:0}
    m.interval = {town:300, weather:300, transit:30, railschedule:300, alerts:60}
    m.backgroundIndex = Rnd(7) - 1
    m.eventsInset = 48
    m.stationClockEnabled = true
    m.stationMotionPercent = 100
    m.eventDays = 7
    m.eventPageSeconds = 25
    m.eventMaxRows = 17
    m.transitWarmup = 15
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
    m.safeLeft = 120
    m.safeRight = 1920 - m.safeLeft
    m.safeWidth = m.safeRight - m.safeLeft
    m.clock = label(m.header, "", 1420, 41, m.safeRight - 1420, 73, 58, m.colors.gold, true)
    m.clock.horizAlign = "right"
    m.progress = block(m.footer, m.safeLeft, 1020, m.safeWidth, 4, m.colors.gold)
    m.qrSize = 111
    m.stationQrSize = 148
    m.qr = picture(m.footer, "pkg:/images/qr.png", m.safeRight - m.qrSize, 901, m.qrSize, m.qrSize)
    m.eventQR = label(m.footer, "Scan for more information", m.safeRight - 700, 940, 562, 45, 30, m.colors.gold, true)
    m.eventQR.horizAlign = "right"
    m.eventQR.visible = false
    m.logo = picture(m.header, "pkg:/images/logo.png", m.safeLeft, 24, 374, 106)
    m.alertGroup = CreateObject("roSGNode", "Group")
    m.alertGroup.clippingRect = [m.safeLeft, 934, m.safeWidth, 92]
    m.footer.AppendChild(m.alertGroup)
    block(m.alertGroup, m.safeLeft, 934, m.safeWidth, 92, "0x86262CFF")
    m.ticker = label(m.alertGroup, "", 1824, 937, 0, 84, 38, m.colors.white, true)
    m.alertGroup.visible = false
    m.alertText = ""
    m.alertRows = []
    m.shownAlert = ""
    m.weatherHeader = CreateObject("roSGNode", "Group")
    m.header.AppendChild(m.weatherHeader)
    refreshFeeds(0)
    renderWeatherHeader()
    drawSlide()
    preparePhoto()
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
    if m.alertRows.Count() > 0 and m.alertText <> m.shownAlert
        m.shownAlert = m.alertText
        m.slide = {kind:"alerts", seconds:20, items:m.alertRows}
        drawSlide()
        m.age.Mark()
        age = 0
    end if
    if m.slide.kind = "alerts" and m.alertRows.Count() = 0 then age = m.slide.seconds
    if age >= m.slide.seconds
        nextSlide()
        age = 0
    end if
    m.progress.width = m.safeWidth * (1 - age / m.slide.seconds)
    if m.alertGroup.visible
        distance = 1920 + m.ticker.boundingRect().width + 80
        moved = (elapsed - m.alertStart) * 155
        m.ticker.translation = [1920 - (moved - Int(moved / distance) * distance), 937]
    end if
    if m.slide.kind = "dinner" then animateDinner(age)
    if m.slide.kind = "station" then bounceTick()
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
    if result.kind = "transit" or result.kind = "railschedule" then m.transitDirty = true
    if result.key = "tvsettings" and type(result.value) = "roAssociativeArray"
        m.eventsInset = settingNumber(result.value.eventsLeftInset, 48, 36, 120)
        m.stationClockEnabled = true
        if result.value.stationClockEnabled = false then m.stationClockEnabled = false
        m.stationMotionPercent = settingNumber(result.value.stationMotionPercent, 100, 50, 150)
        m.eventDays = settingNumber(result.value.eventDays, 7, 1, 14)
        m.eventPageSeconds = settingNumber(result.value.eventPageSeconds, 25, 15, 45)
        m.eventMaxRows = settingNumber(result.value.eventMaxRows, 17, 6, 17)
        m.transitWarmup = settingNumber(result.value.transitWarmupSeconds, 15, 9, 30)
        m.interval.transit = settingNumber(result.value.transitRefreshSeconds, 30, 20, 120)
    end if
    if result.kind = "alerts" then updateAlert(utcNow().AsSeconds())
end sub

function settingNumber(value as dynamic, fallback as integer, low as integer, high as integer) as integer
    if type(value) <> "roInt" and type(value) <> "Integer" then return fallback
    if value < low then return low
    if value > high then return high
    return value
end function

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
    if m.slide.kind = "transit" and m.session.TotalMilliseconds() < m.transitWarmup * 1000
        if not railReady()
            m.round.Push(m.slide)
            m.slide = m.round.Shift()
        end if
    end if
    while m.slide.kind = "hey"
        m.slide.items = heyNorwood()
        if m.slide.items.Count() > 0 then exit while
        if m.round.Count() = 0 then buildRound()
        m.slide = m.round.Shift()
    end while
    if m.slide.kind = "photo"
        if m.preload = invalid or m.preload.loadStatus <> "ready"
            preparePhoto()
            m.slide = {kind:"station", seconds:8}
        else
            m.slide.item = m.preloadItem
        end if
    end if
    if m.slide.kind = "trivia" and not m.slide.reveal
        m.question = selectUnique(rows("trivia", "trivia"), m.triviaSeen, "q")
    end if
    drawSlide()
    m.age.Mark()
    if m.slide.kind <> "photo" then preparePhoto()
end sub

function railReady() as boolean
    for i = 0 to 2
        id = i.ToStr()
        if m.updated["prediction" + id] = invalid and m.updated["schedule" + id] = invalid then return false
    end for
    return true
end function

sub buildRound()
    groups = []
    groups.Push([{kind:"weather", seconds:20}])
    groups.Push([{kind:"transit", seconds:30}])
    if heyNorwood().Count() > 0 then groups.Push([{kind:"hey", seconds:18}])
    appendEventPages(groups, upcomingEvents())
    appendPages(groups, "news", latestNews(), 8)
    appendPages(groups, "giving", activeGiving(), 8)
    groups.Push([{kind:"trivia", seconds:15, reveal:false}, {kind:"trivia", seconds:8, reveal:true}])
    if m.top.showDinnerSpinner then groups.Push([{kind:"dinner", seconds:12}])
    groups.Push([{kind:"station", seconds:30}])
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

sub appendEventPages(groups as object, items as object)
    if items.Count() = 0 then return
    group = []
    batch = []
    day = ""
    y = 275
    for each item in items
        dateBreak = day <> item.day
        nextY = y
        if dateBreak and batch.Count() > 0 then nextY += 4
        if nextY + 36 > 911 or batch.Count() >= m.eventMaxRows
            group.Push({kind:"events", seconds:m.eventPageSeconds, items:batch})
            batch = []
            day = ""
            y = 275
            dateBreak = true
        end if
        if dateBreak
            day = item.day
            if batch.Count() > 0 then y += 4
        end if
        item.boardY = y
        item.showDate = dateBreak
        batch.Push(item)
        y += 36
    end for
    if batch.Count() > 0 then group.Push({kind:"events", seconds:m.eventPageSeconds, items:batch})
    groups.Push(group)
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
        group.Push({kind:kind, seconds:m.eventPageSeconds, items:batch})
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
    publishers = CreateObject("roRegex", "^(The Norwood Record|Norwood Town News|Norwood Public Schools|Norwood Community Media|Town of Norwood|Norwood (Police|Fire)( Department)?|Patch|NBC Boston|WCVB|WBZ|Boston 25 News|7News|The Boston Globe|Boston Herald|CBS Boston|Boston\.com)$", "i")
    editorial = CreateObject("roRegex", "\b(editorial|opinion|op-ed|commentary|letter to the editor|guest (column|essay)|press release|sponsored|advertorial|advertisement|paid partnership)\b", "i")
    columns = CreateObject("roRegex", "^(good deeds:|thank you from the arts|sowa\? sono|a .?gift.? that had to be given|the loneliness of the long-distance runner|i served in the air national guard|when a boss didn.t know best|what happens to my railroad retirement|in this issue)|shop local|grand opening|ribbon cutting|scratch ticket|junk teens|business spotlight|restaurant spotlight|meet the owner|now open|now hiring|special offer|\bdeal of the (day|week)\b", "i")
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
        source = sourceSuffix.Replace(strOr(item.source).Trim(), "")
        if not publishers.IsMatch(source) or item.editorial = true or item.opinion = true or editorial.IsMatch(title) or columns.IsMatch(title)
            continue for
        end if
        if item.sponsored = true or item.isSponsored = true or item.advertisement = true or item.promotional = true
            continue for
        end if
        tags = strOr(item.category) + " " + strOr(item.type) + " " + strOr(item.contentType) + " " + strOr(item.label)
        if item.tags <> invalid then tags += FormatJson(item.tags)
        link = strOr(item.url)
        if editorial.IsMatch(tags) or editorial.IsMatch(link) or promo.IsMatch(tags) or promoTitle.IsMatch(title) or promoSummary.IsMatch(strOr(item.summary)) or promoUrl.IsMatch(link)
            continue for
        end if
        headlines.Push({title:title, stamp:stamp, link:link, detail:source + "  •  " + dateText(stamp)})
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
    noise = CreateObject("roRegex", "^(practice|no school|early release|first day back|180th|185th)", "i")
    seen = {}
    libraryCounts = {}
    now = utcNow().AsSeconds()
    today = Left(eastern(now).ToISOString(), 10)
    ' All windows include today. Anchor at noon so DST cannot shift the date.
    lastDay = Left(eastern(localEpoch(today, "12:00") + (m.eventDays-1)*86400).ToISOString(), 10)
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
        if strOr(item.town, "Norwood") <> "Norwood" or item.out_of_town = true or title = "" or noise.IsMatch(title) or Instr(1, LCase(title), "cancel") > 0
            continue for
        end if
        if item.session_based = true or item.calendar_only = true then continue for
        key = day + "|" + LCase(title)
        if seen.DoesExist(key) then continue for
        seen[key] = true
        hour = strOr(item.start.time)
        prettyTime = ""
        if hour <> "" and hour <> "00:00"
            stamp = localEpoch(day, hour)
            if day = today and stamp < now - 3600
                continue for
            end if
            prettyTime = clockText(eastern(stamp))
        end if
        priority = "1"
        if Instr(1, LCase(venue), "common") > 0 then priority = "0"
        isLibrary = Instr(1, LCase(venue), "library") > 0 or Instr(1, strOr(item.source_id), "library") > 0
        if isLibrary then priority = "2"
        events.Push({title:title, day:day, date:dateText(localEpoch(day, "12:00")), time:prettyTime, library:isLibrary, order:day + priority + hour})
    end for
    events.SortBy("order")
    selected = []
    for each entry in events
        if entry.library
            count = libraryCounts[entry.day]
            if count = invalid then count = 0
            if count >= 4 then continue for
            libraryCounts[entry.day] = count + 1
        end if
        selected.Push(entry)
    end for
    return selected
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

function heyNorwood() as object
    now = utcNow().AsSeconds()
    today = Left(eastern(now).ToISOString(), 10)
    notices = []
    parking = strOr(m.snapshot.homepage)
    deadline = CreateObject("roRegex", "until April 1, ([0-9]{4})$", "i").Match(parking)
    if deadline.Count() > 1 and today <= deadline[1] + "-04-01"
        notices.Push({title:parking, detail:"Town parking rules and exemption details at Norwood.ma"})
    end if
    civic = m.snapshot.civic
    if civic = invalid then return notices
    if type(civic) = "roAssociativeArray" then civic = civic.notices
    if type(civic) <> "roArray" then return notices
    highlights = CreateObject("roRegex", "town meeting|select board|school committee|planning board|public hearing|zoning board", "i")
    suffix = CreateObject("roRegex", " meeting$", "i")
    normalized = CreateObject("roRegex", "[^a-z0-9]+", "i")
    timePattern = CreateObject("roRegex", "^([0-9]{1,2}):([0-9]{2})", "")
    seen = {}
    meetings = []
    for each notice in civic
        if notice.kind <> "meeting" and notice.kind <> "community_meeting" then continue for
        if notice.date <> today or notice.cancelled = true or notice.status = "cancelled" then continue for
        title = strOr(notice.title).Trim()
        if title = "" then continue for
        if notice.kind <> "community_meeting" and notice.highlight <> true and not highlights.IsMatch(title) then continue for
        timeMatch = timePattern.Match(strOr(notice.start_time))
        if timeMatch.Count() <> 3 then continue for
        startTime = localEpoch(today, Right("0" + timeMatch[1], 2) + ":" + timeMatch[2])
        if now >= startTime + 3600 then continue for
        key = normalized.ReplaceAll(LCase(suffix.Replace(title, "")), " ").Trim() + "|" + startTime.ToStr()
        if seen.DoesExist(key) then continue for
        seen[key] = true
        meetings.Push({title:title, detail:"Today  •  " + clockText(eastern(startTime)), order:startTime})
    end for
    meetings.SortBy("order")
    for each meeting in meetings
        if notices.Count() >= 4 then exit for
        notices.Push(meeting)
    end for
    return notices
end function

sub updateAlert(now as double)
    alerts = []
    emergency = CreateObject("roRegex", "child abduction|amber alert|silver alert|missing person|evacuation|shelter in place|civil emergency|local area emergency|911 telephone outage", "i")
    seen = {}
    if recent("local", 300)
        for each alert in rows("local")
            severity = LCase(strOr(alert.severity))
            title = strOr(alert.title, strOr(alert.event)).Trim()
            if alert.active <> true or title = "" or epoch(strOr(alert.expires)) <= now then continue for
            if severity = "major" or severity = "severe" or severity = "extreme" or severity = "emergency" or emergency.IsMatch(title)
                key = LCase(title)
                if seen.DoesExist(key) then continue for
                seen[key] = true
                alerts.Push({title:title, summary:strOr(alert.summary), detail:strOr(alert.source, "Norwood.ma local alerts")})
            end if
        end for
    end if
    if recent("weather", 300)
        response = m.snapshot.weather
        if response.features <> invalid
            for each feature in response.features
                p = feature.properties
                if p = invalid then continue for
                if p.status <> "Actual" or p.messageType = "Cancel" or epoch(strOr(p.expires)) <= now then continue for
                title = strOr(p.event).Trim()
                if title = "" then continue for
                if p.severity = "Severe" or p.severity = "Extreme" or emergency.IsMatch(title)
                    key = LCase(title)
                    if seen.DoesExist(key) then continue for
                    seen[key] = true
                    alerts.Push({title:title, summary:strOr(p.headline), detail:strOr(p.senderName, "National Weather Service")})
                end if
            end for
        end if
    end if
    messages = []
    for each alert in alerts
        line = alert.detail + "  •  " + alert.title
        if alert.summary <> "" then line += "  •  " + alert.summary
        messages.Push(line)
    end for
    content = messages.Join("           ◆           ")
    if content <> m.alertText
        m.alertText = content
        m.alertRows = alerts
        if content = "" then m.shownAlert = ""
        m.alertGroup.visible = content <> ""
        m.ticker.text = content
        m.alertStart = m.session.TotalMilliseconds() / 1000
        layoutSafe()
    end if
end sub
