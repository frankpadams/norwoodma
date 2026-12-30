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
    m.mirrored = {}
    m.forceLocalPhoto = false
    m.offlineRotation = false
    m.tasks = {}
    m.nextFetch = {town:0, community:0, weather:0, transit:0, railschedule:0, alerts:0}
    m.interval = {town:300, community:120, weather:300, transit:30, railschedule:300, alerts:60}
    m.backgroundIndex = Rnd(7) - 1
    m.lastBackgroundIndex = -1
    m.backgroundSeen = {}
    m.lastBackgroundPhoto = invalid
    m.backgroundPhotoIds = ["frank-town-common-event","frank-norwood-sky","frank-colonial-muster","frank-rainbow-washington-st","frank-town-seal-window","frank-norwood-high-night","frank-town-common-gazebo-september"]
    m.excludedPhotoIds = {"frank-norwood-sky":true}
    m.excludedBackgroundPhotoIds = {"frank-norwood-sky":true}
    m.eventsInset = 48
    m.stationClockEnabled = true
    m.stationMotionPercent = 100
    m.eventDays = 7
    m.eventPageSeconds = 25
    m.eventMaxRows = 16
    m.heyMaxRows = 4
    m.heyDirty = false
    m.heySignature = ""
    m.slideDurations = {weather:20,transit:30,hey:18,news:25,giving:25,trivia:15,triviaReveal:8,dinner:12,station:30,photo:8,alerts:25}
    m.slideEnabled = {}
    m.customSlides = []
    m.slideOrder = []
    m.backgroundRotation = "all"
    m.photoEverySeconds = 60
    m.photoEverySlides = 4
    m.photoCreditStyle = "shadow"
    m.photoTitleEnabled = true
    m.photoCreditEnabled = true
    m.photoFraming = {}
    m.photoCreditPosition = "bottom"
    m.photoCreditAlign = "right"
    m.alertCrawlSpeed = 80
    m.alertCrawlHeight = 48
    m.alertCrawlFontSize = 32
    m.alertLayout = {sideInset:72,topInset:22,gap:10,eyebrowSize:28,titleSize:64,bodySize:42,minBodySize:36,sourceSize:27}
    m.branding = {qrImageUrl:"",logoImageUrl:""}
    bundledConfig = ParseJson(ReadAsciiFile("pkg:/data/roku-settings.json"))
    if type(bundledConfig) = "roAssociativeArray" then applyDisplaySettings(bundledConfig)
    m.transitWarmup = 15
    m.round = []
    m.triviaSeen = {}
    m.photoSeen = {}
    m.restaurantSeen = {}
    m.fonts = {}
    m.expiry = 0
    m.lastSecond = -1
    m.clockValue = clockText(eastern(utcNow().AsSeconds()))
    m.alertDirty = true
    m.weatherDirty = true
    m.weatherSlideDirty = true
    m.weatherSlideDay = ""
    m.tickerDistance = 0
    m.slide = {kind:"station", seconds:9}
    m.age = CreateObject("roTimespan")
    m.session = CreateObject("roTimespan")
    m.safeLeft = 120
    m.safeRight = 1920 - m.safeLeft
    m.safeWidth = m.safeRight - m.safeLeft
    ' The header remains a solid navy band; remotely rotated photos must never
    ' extend visually behind the logo, clock or weather.
    block(m.header,0,0,1920,130,m.colors.navy)
    m.clock = label(m.header, "", 1420, 41, m.safeRight - 1420, 73, 58, m.colors.gold, true)
    m.clock.horizAlign = "right"
    m.clock.text = m.clockValue
    m.progress = block(m.footer, m.safeLeft, 1020, m.safeWidth, 4, m.colors.gold)
    m.qrSize = 111
    m.stationQrSize = 148
    m.qr = brandPicture(m.footer, "pkg:/images/qr.png", m.branding.qrImageUrl, m.safeRight - m.qrSize, 901, m.qrSize, m.qrSize)
    m.eventQR = label(m.footer, "Scan for more information", m.safeRight - 700, 940, 562, 45, 30, m.colors.gold, true)
    m.eventQR.horizAlign = "right"
    m.eventQR.visible = false
    m.logo = brandPicture(m.header, "pkg:/images/logo.png", m.branding.logoImageUrl, m.safeLeft, 24, 374, 106)
    ' Restore the deployed single-label footer ticker; only the colors change.
    m.alertGroup = CreateObject("roSGNode", "Group")
    m.alertCrawlY = 1026-m.alertCrawlHeight
    m.alertGroup.clippingRect = [m.safeLeft,m.alertCrawlY,m.safeWidth,m.alertCrawlHeight]
    m.footer.AppendChild(m.alertGroup)
    m.alertBar = block(m.alertGroup,m.safeLeft,m.alertCrawlY,m.safeWidth,m.alertCrawlHeight,"0xF6D443FF")
    m.ticker = label(m.alertGroup,"",1824,m.alertCrawlY,0,m.alertCrawlHeight,m.alertCrawlFontSize,"0x151515FF",true)
    m.appliedCrawlHeight = m.alertCrawlHeight
    m.appliedCrawlFontSize = m.alertCrawlFontSize
    m.alertGroup.visible = false
    m.alertText = ""
    m.alertKey = ""
    m.alertRows = []
    m.alertDetailsPending = false
    m.alertStart = 0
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
        syncBranding()
        if m.template.uri <> "" and m.template.loadStatus = "failed"
            index = nextBackground(false)
            if index >= 0 then m.template.uri = "pkg:/images/background-" + index.ToStr() + ".jpg"
        end if
        nextClock = clockText(eastern(now))
        if nextClock <> m.clockValue
            m.clockValue = nextClock
            m.clock.text = nextClock
        end if
        refreshFeeds(elapsed)
        if m.slide.kind <> "station"
            if m.heyDirty
                m.heyDirty = false
                refreshHeyQueue()
            end if
            if m.alertDirty or now mod 15 = 0
                m.alertDirty = false
                updateAlert(now)
            end if
            if m.weatherDirty or now mod 60 = 0
                m.weatherDirty = false
                renderWeatherHeader()
            end if
            if m.slide.kind = "weather"
                today = Left(eastern(now).ToISOString(),10)
                if m.weatherSlideDirty or today <> m.weatherSlideDay
                    ' Populate delayed weather/astronomy results without resetting
                    ' the slide timer, changing backgrounds, or touching the bounce page.
                    clear(m.body)
                    renderWeatherSlide()
                    layoutSafe()
                end if
            end if
            if m.slide.kind = "transit" and (m.transitDirty = true or now mod 15 = 0) then renderTransitBoard()
        end if
    end if

    if m.slide.kind = "alerts" and m.slide.alertKey <> m.alertKey then age = m.slide.seconds
    if age >= m.slide.seconds
        print "Norwood 2.13.44 leaving slide: "; m.slide.kind
        nextSlide()
        print "Norwood 2.13.44 entered slide: "; m.slide.kind
        age = 0
    end if
    m.progress.width = m.safeWidth * (1 - age / m.slide.seconds)
    if m.slide.kind <> "station" and m.alertGroup.visible
        if m.tickerDistance <= 0
            measured = m.ticker.boundingRect().width
            if measured <= 0 then measured = tvTextWidth(m.alertText,m.appliedCrawlFontSize,true)
            m.tickerDistance = 1920 + measured + 80
        end if
        distance = m.tickerDistance
        moved = (elapsed - m.alertStart) * m.alertCrawlSpeed
        if moved < 0 then moved = 0
        m.ticker.translation = [1920 - (moved - Int(moved / distance) * distance), m.alertCrawlY]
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
    m.mirrored[result.key] = false
    if result.mirrored = true then m.mirrored[result.key] = true
    if result.key = "current" or result.key = "backup" or result.key = "community" or result.key = "forecast" then m.weatherDirty = true
    if result.key = "backup" or result.key = "community" or result.key = "forecast" or result.key = "river" or result.key = "history" then m.weatherSlideDirty = true
    if result.key = "community" or result.key = "civic" or result.key = "homepage" then m.heyDirty = true
    if result.kind = "transit" or result.kind = "railschedule" then m.transitDirty = true
    if result.key = "tvsettings" and type(result.value) = "roAssociativeArray"
        m.eventsInset = settingNumber(result.value.eventsLeftInset, 48, 36, 120)
        m.stationClockEnabled = true
        if result.value.stationClockEnabled = false then m.stationClockEnabled = false
        m.stationMotionPercent = settingNumber(result.value.stationMotionPercent, 100, 50, 150)
        m.eventDays = settingNumber(result.value.eventDays, 7, 1, 14)
        m.eventPageSeconds = settingNumber(result.value.eventPageSeconds, 25, 15, 45)
        m.eventMaxRows = settingNumber(result.value.eventMaxRows, 16, 6, 16)
        m.transitWarmup = settingNumber(result.value.transitWarmupSeconds, 15, 9, 30)
        m.interval.transit = settingNumber(result.value.transitRefreshSeconds, 30, 20, 120)
        applyDisplaySettings(result.value)
    end if
    if result.kind = "alerts" or result.key = "river" then m.alertDirty = true
end sub

' This is controlled by the site's owner, not by viewer preferences.
sub applyDisplaySettings(config as object)
    nextCrawlSpeed = settingNumber(config.alertCrawlPixelsPerSecond,80,40,160)
    ' Keep the current crawl position if the owner edits the speed mid-scroll.
    if nextCrawlSpeed <> m.alertCrawlSpeed and m.session <> invalid and m.alertStart <> invalid
        elapsed = m.session.TotalMilliseconds() / 1000
        m.alertStart = elapsed - (elapsed-m.alertStart)*m.alertCrawlSpeed/nextCrawlSpeed
    end if
    m.alertCrawlSpeed = nextCrawlSpeed
    m.alertCrawlHeight = settingNumber(config.alertCrawlHeight,48,42,60)
    m.alertCrawlFontSize = settingNumber(config.alertCrawlFontSize,32,26,38)
    if m.alertCrawlFontSize > m.alertCrawlHeight-10 then m.alertCrawlFontSize = m.alertCrawlHeight-10
    m.heyMaxRows = settingNumber(config.heyMaxRows,4,1,6)
    m.interval.community = settingNumber(config.communityRefreshSeconds,120,60,300)
    alertConfig = config.alertLayout
    if type(alertConfig) <> "roAssociativeArray" then alertConfig = {}
    nextAlertLayout = {sideInset:settingNumber(alertConfig.sideInset,72,60,150),topInset:settingNumber(alertConfig.topInset,22,16,45),gap:settingNumber(alertConfig.gap,10,2,18),eyebrowSize:settingNumber(alertConfig.eyebrowSize,28,22,36),titleSize:settingNumber(alertConfig.titleSize,64,44,68),bodySize:settingNumber(alertConfig.bodySize,42,30,48),minBodySize:settingNumber(alertConfig.minBodySize,36,30,40),sourceSize:settingNumber(alertConfig.sourceSize,27,20,30)}
    if nextAlertLayout.minBodySize > nextAlertLayout.bodySize then nextAlertLayout.minBodySize = nextAlertLayout.bodySize
    if m.alertLayout = invalid
        m.alertDetailsPending = true
    else if FormatJson(m.alertLayout) <> FormatJson(nextAlertLayout)
        m.alertDetailsPending = true
    end if
    m.alertLayout = nextAlertLayout
    defaultsLabels = {inbound:"Inbound → South Station",outbound:"Outbound → {destination}",outboundUnknown:"Outbound"}
    m.transitLabels = {}
    configuredLabels = config.transitLabels
    if type(configuredLabels) <> "roAssociativeArray" then configuredLabels = {}
    for each key in defaultsLabels
        value = strOr(configuredLabels[key],defaultsLabels[key]).Trim()
        if value = "" or Len(value) > 100 then value = defaultsLabels[key]
        m.transitLabels[key] = value
    end for
    m.transitDirty = true
    defaults = {weather:20,transit:30,hey:18,news:m.eventPageSeconds,giving:m.eventPageSeconds,trivia:15,triviaReveal:8,dinner:12,station:30,photo:8,alerts:25}
    durations = config.slideSeconds
    if type(durations) <> "roAssociativeArray" then durations = {}
    for each kind in defaults
        minimum = 5
        if kind = "alerts" then minimum = 20
        m.slideDurations[kind] = settingNumber(durations[kind], defaults[kind], minimum, 120)
    end for
    enabled = config.slideEnabled
    if type(enabled) <> "roAssociativeArray" then enabled = {}
    m.slideEnabled = {}
    for each kind in ["weather","transit","hey","events","news","giving","trivia","dinner","photos","station"]
        m.slideEnabled[kind] = settingBoolean(enabled[kind], true)
    end for
    m.photoEverySeconds = settingNumber(config.photoEverySeconds,60,20,300)
    m.photoEverySlides = settingNumber(config.photoEverySlides,4,1,20)
    m.photoTitleEnabled = settingBoolean(config.photoTitleEnabled,true)
    m.photoCreditEnabled = settingBoolean(config.photoCreditEnabled,true)
    style = LCase(strOr(config.photoCreditStyle,"shadow"))
    if style <> "shadow" and style <> "panel" and style <> "plain" then style = "shadow"
    m.photoCreditStyle = style
    position = LCase(strOr(config.photoCreditPosition,"bottom"))
    if position <> "top" then position = "bottom"
    m.photoCreditPosition = position
    align = LCase(strOr(config.photoCreditAlign,"right"))
    if align <> "below" then align = "right"
    m.photoCreditAlign = align
    framing = config.photoFraming
    if type(framing) <> "roAssociativeArray" then framing = {}
    m.photoFraming = framing
    m.slideOrder = []
    if type(config.slideOrder) = "roArray" then m.slideOrder = config.slideOrder
    m.customSlides = []
    if type(config.customSlides) = "roArray" then m.customSlides = config.customSlides
    m.backgroundRotation = strOr(config.backgroundRotation,"all")
    m.excludedPhotoIds = exclusionSet(config.excludedPhotoIds)
    m.excludedBackgroundPhotoIds = exclusionSet(config.excludedBackgroundPhotoIds)
    brand = config.branding
    if type(brand) <> "roAssociativeArray" then brand = {}
    m.branding = {qrImageUrl:brandAssetUrl(brand.qrImageUrl),logoImageUrl:brandAssetUrl(brand.logoImageUrl)}
    syncBranding()
end sub

' Only owner-hosted HTTPS branding assets are accepted.
function brandAssetUrl(value as dynamic) as string
    url = strOr(value,"")
    if Left(url, Len("https://norwood.ma/")) = "https://norwood.ma/" then return url
    if Left(url, Len("https://www.norwood.ma/")) = "https://www.norwood.ma/" then return url
    return ""
end function

' Leave packaged fallback visible until the remote asset has loaded.
sub syncBranding()
    if m.qr <> invalid then refreshBrandPicture(m.qr,m.branding.qrImageUrl)
    if m.logo <> invalid then refreshBrandPicture(m.logo,m.branding.logoImageUrl)
    if m.bounceNodes <> invalid
        if m.slide.kind = "station"
            if m.bounceNodes.Count() >= 2
                refreshBrandPicture(m.bounceNodes[0],m.branding.logoImageUrl)
                refreshBrandPicture(m.bounceNodes[1],m.branding.qrImageUrl)
            end if
        end if
    end if
end sub

function exclusionSet(value as dynamic) as object
    result = {}
    if type(value) <> "roArray" then return {"frank-norwood-sky":true}
    for each id in value
        name = LCase(strOr(id).Trim())
        if name <> "" then result[name] = true
    end for
    return result
end function

function backgroundAllowed(index as integer) as boolean
    if index < 0 or index >= m.backgroundPhotoIds.Count() then return false
    return not m.excludedBackgroundPhotoIds.DoesExist(m.backgroundPhotoIds[index])
end function

function nextBackground(reveal as boolean) as integer
    if reveal and backgroundAllowed(m.lastBackgroundIndex) then return m.lastBackgroundIndex
    for attempt = 1 to m.backgroundPhotoIds.Count()
        index = m.backgroundIndex
        m.backgroundIndex = (index + 1) mod m.backgroundPhotoIds.Count()
        if backgroundAllowed(index)
            m.lastBackgroundIndex = index
            return index
        end if
    end for
    m.lastBackgroundIndex = -1
    return -1
end function

function settingBoolean(value as dynamic, fallback as boolean) as boolean
    if type(value) = "roBoolean" or type(value) = "Boolean" then return value
    return fallback
end function

function showSlide(kind as string) as boolean
    return settingBoolean(m.slideEnabled[kind],true)
end function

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
    if m.round.Count() = 0
        buildRound()
        m.alertDetailsPending = false
    else if m.alertDetailsPending
        m.alertDetailsPending = false
        details = alertDetailPages(m.alertRows)
        for each queued in m.round
            if queued.kind <> "alerts" then details.Push(queued)
        end for
        m.round = details
        if m.round.Count() = 0 then buildRound()
    end if
    m.slide = m.round.Shift()
    while m.slide.kind = "alerts" and m.slide.alertKey <> m.alertKey
        if m.round.Count() = 0 then buildRound()
        m.slide = m.round.Shift()
    end while
    if m.slide.kind = "transit" and m.session.TotalMilliseconds() < m.transitWarmup * 1000
        if not railReady()
            m.round.Push(m.slide)
            m.slide = m.round.Shift()
        end if
    end if
    ' A placeholder is resolved just before display, after asynchronous feeds
    ' have arrived. Queue every page, never replace later pages with page one.
    while m.slide.kind = "hey" and m.slide.items = invalid
        currentNotices = heyNorwood()
        m.heySignature = FormatJson(currentNotices)
        pages = heyNoticePages(currentNotices)
        if pages.Count() > 0
            m.slide = pages.Shift()
            pages.Append(m.round)
            m.round = pages
            exit while
        end if
        if m.round.Count() = 0
            m.slide = {kind:"station",seconds:8}
            exit while
        end if
        m.slide = m.round.Shift()
    end while
    if not slideDataFresh(m.slide.kind) then m.slide = {kind:"photo",seconds:m.slideDurations.photo}
    if m.slide.kind = "photo"
        if m.preload = invalid or m.preload.loadStatus <> "ready"
            preparePhoto()
            m.slide = {kind:"station", seconds:8}
        else
            m.slide.item = m.preloadItem
        end if
    end if
    if m.slide.kind = "custom" and (not recent("tvsettings",86400) or not customActive(m.slide.item)) then m.slide = {kind:"station",seconds:8}
    if m.slide.kind = "trivia" and not m.slide.reveal
        m.question = selectUnique(rows("trivia", "trivia"), m.triviaSeen, "q")
    end if
    drawSlide()
    m.lastSecond = -1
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

function slideDataFresh(kind as string) as boolean
    if kind = "weather" then return recent("forecast",1800) or recent("backup",1800)
    if kind = "transit"
        if recent("vehicles",120) then return true
        for i = 0 to 2
            id = i.ToStr()
            if recent("prediction"+id,150) or recent("schedule"+id,1800) or recent("tomorrow"+id,1800) then return true
        end for
        return false
    end if
    if kind = "events" then return recent("events",1800) or recent("regional",1800) or recent("civic",1800)
    if kind = "news" then return recent("news",1800)
    if kind = "giving" then return recent("giving",1800)
    if kind = "hey" then return recent("community",600) or recent("civic",1800) or recent("homepage",1800)
    return true
end function

sub buildRound()
    groups = []
    if showSlide("weather") and slideDataFresh("weather") then groups.Push([{kind:"weather", seconds:m.slideDurations.weather}])
    if showSlide("transit") and slideDataFresh("transit") then groups.Push([{kind:"transit", seconds:m.slideDurations.transit}])
    if showSlide("hey") and slideDataFresh("hey") then groups.Push([{kind:"hey", seconds:m.slideDurations.hey}])
    if showSlide("events") then appendEventPages(groups, upcomingEvents())
    if showSlide("news") then appendPages(groups, "news", latestNews(), 6)
    if m.alertRows.Count() > 0 then groups.Push(alertDetailPages(m.alertRows))
    if showSlide("giving") then appendPages(groups, "giving", activeGiving(), 8)
    if showSlide("trivia") then groups.Push([{kind:"trivia", seconds:m.slideDurations.trivia, reveal:false}, {kind:"trivia", seconds:m.slideDurations.triviaReveal, reveal:true}])
    if m.top.showDinnerSpinner and showSlide("dinner") then groups.Push([{kind:"dinner", seconds:m.slideDurations.dinner}])
    if showSlide("station") then groups.Push([{kind:"station", seconds:m.slideDurations.station}])
    for each item in m.customSlides
        if customActive(item)
            template = strOr(item.template,"announcement")
            if template = "announcement" or template = "information" or template = "image" or template = "list" or template = "statistics"
                groups.Push([{kind:"custom",item:item,seconds:settingNumber(item.seconds,20,8,120)}])
            end if
        end if
    end for
    ' When live content is absent, prefer an offline photo/bounce rotation.
    m.offlineRotation = not slideDataFresh("weather") and not slideDataFresh("transit") and not slideDataFresh("events") and not slideDataFresh("news") and not slideDataFresh("giving") and not slideDataFresh("hey")
    if m.offlineRotation
        groups = [[{kind:"station",seconds:m.slideDurations.station}]]
        if m.alertRows.Count() > 0 then groups.Push(alertDetailPages(m.alertRows))
    end if
    if groups.Count() = 0 then groups.Push([{kind:"station",seconds:15}])
    groups = orderGroups(groups)
    if m.firstRound <> true
        start = Rnd(groups.Count()) - 1
        for i = 1 to start
            groups.Push(groups.Shift())
        end for
        m.firstRound = true
    end if
    havePhotos = (showSlide("photos") or m.offlineRotation) and photoPool().Count() > 0
    duration = 0
    count = 0
    for g = 0 to groups.Count() - 1
        for each slide in groups[g]
            m.round.Push(slide)
            duration += slide.seconds
            count += 1
        end for
        if (duration >= m.photoEverySeconds or count >= m.photoEverySlides or g = groups.Count() - 1) and havePhotos
            m.round.Push({kind:"photo", seconds:m.slideDurations.photo})
            duration = 0
            count = 0
        end if
    end for
end sub

sub appendEventPages(groups as object, items as object)
    if items.Count() = 0 then return
    pages = []
    batch = []
    dayItems = []
    day = ""
    for each item in items
        if day <> "" and day <> item.day
            batch = packEventDay(pages, batch, dayItems)
            dayItems = []
        end if
        day = item.day
        dayItems.Push(item)
    end for
    batch = packEventDay(pages, batch, dayItems)
    if batch.Count() > 0 then pages.Push({kind:"events", seconds:m.eventPageSeconds, items:batch})
    if pages.Count() > 0 then groups.Push(pages)
end sub

function packEventDay(pages as object, batch as object, dayItems as object) as object
    together = []
    together.Append(batch)
    together.Append(dayItems)
    if eventPageFits(together) then return together
    if eventPageFits(dayItems)
        if batch.Count() > 0 then pages.Push({kind:"events", seconds:m.eventPageSeconds, items:batch})
        return dayItems
    end if
    for each item in dayItems
        nextBatch = []
        nextBatch.Append(batch)
        nextBatch.Push(item)
        if batch.Count() > 0 and not eventPageFits(nextBatch)
            pages.Push({kind:"events", seconds:m.eventPageSeconds, items:batch})
            batch = []
        end if
        batch.Push(item)
    end for
    return batch
end function

function eventPageFits(items as object) as boolean
    if items.Count() > m.eventMaxRows then return false
    y = 275
    day = ""
    for each entry in items
        if day <> "" and day <> entry.day then y += 4
        y += eventRowHeight(entry, 24)
        day = entry.day
    end for
    return y <= 911
end function

sub appendPages(groups as object, kind as string, items as object, limit as integer)
    if items.Count() = 0 then return
    group = []
    pages = Int((items.Count() + limit - 1) / limit)
    for page = 0 to pages - 1
        batch = []
        for i = Int(page * items.Count() / pages) to Int((page + 1) * items.Count() / pages) - 1
            batch.Push(items[i])
        end for
        group.Push({kind:kind, seconds:m.slideDurations[kind], items:batch})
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

function photoPool(background = false as boolean) as object
    photos = []
    author = CreateObject("roRegex", "^Frank\s+(P\.?\s+)?Adams$", "i")
    exclude = CreateObject("roRegex", "wikimedia|wikipedia|historical.?society", "i")
    if not recent("photos",86400) or m.forceLocalPhoto or m.offlineRotation then return bundledPhotoPool(background)
    for each photo in rows("photos", "photos")
        url = strOr(photo.url)
        id = LCase(strOr(photo.id))
        if background
            if m.excludedBackgroundPhotoIds.DoesExist(id) then continue for
        else
            if m.excludedPhotoIds.DoesExist(id) then continue for
        end if
        if url <> "" and strOr(photo.title) <> "" and author.IsMatch(strOr(photo.creator).Trim()) and not exclude.IsMatch(url + strOr(photo.source) + strOr(photo.license))
            if m.mirrored.photos = true
                copy = {}
                copy.Append(photo)
                copy.url = mirrorAssetUrl(url)
                photos.Push(copy)
            else
                photos.Push(photo)
            end if
        end if
    end for
    if photos.Count() = 0 then return bundledPhotoPool(background)
    return photos
end function

function bundledPhotoPool(background as boolean) as object
    photos = []
    for i = 0 to m.backgroundPhotoIds.Count()-1
        id = m.backgroundPhotoIds[i]
        if background
            if m.excludedBackgroundPhotoIds.DoesExist(id) then continue for
        else
            if m.excludedPhotoIds.DoesExist(id) then continue for
        end if
        photos.Push({id:id,url:"pkg:/images/background-"+i.ToStr()+".jpg",title:"Norwood, Massachusetts",creator:"Frank Adams"})
    end for
    return photos
end function

function mirrorAssetUrl(value as string) as string
    url = value
    for each origin in ["https://norwood.ma/","https://www.norwood.ma/"]
        if Left(url,Len(origin)) = origin then url = Mid(url,Len(origin)+1)
    end for
    if Left(url,1) = "/" then url = Mid(url,2)
    if url = "" or Instr(1,url,":") > 0 or Left(url,1) = "/" then return value
    parts = url.Split("?")
    return "https://raw.githubusercontent.com/frankpadams/norwoodma/main/" + parts[0]
end function

function nextRemoteBackground(reveal as boolean) as dynamic
    if m.backgroundRotation <> "all" then return invalid
    if reveal and m.lastBackgroundPhoto <> invalid
        if not m.excludedBackgroundPhotoIds.DoesExist(LCase(strOr(m.lastBackgroundPhoto.id))) then return m.lastBackgroundPhoto
    end if
    m.lastBackgroundPhoto = selectUnique(photoPool(true),m.backgroundSeen,"id")
    return m.lastBackgroundPhoto
end function

function safeImageUrl(value as dynamic) as string
    url = strOr(value)
    if Left(url,5) = "pkg:/" then return url
    if Left(url,8) = "https://" then return url
    if Left(url,1) = "/" then url = Mid(url,2)
    if url <> "" and Instr(1,url,":") = 0 and Left(url,1) <> "/" then return "https://norwood.ma/" + url
    return ""
end function

function customActive(item as dynamic) as boolean
    if type(item) <> "roAssociativeArray" then return false
    if item.enabled = false or strOr(item.id) = "" or strOr(item.title) = "" then return false
    if item.platform = "web" then return false
    today = Left(eastern(utcNow().AsSeconds()).ToISOString(),10)
    if strOr(item.startDate) <> "" and today < item.startDate then return false
    if strOr(item.endDate) <> "" and today > item.endDate then return false
    return true
end function

function groupKey(group as object) as string
    if group.Count() = 0 then return ""
    if group[0].kind = "custom" then return "custom:" + strOr(group[0].item.id)
    return group[0].kind
end function

function orderGroups(groups as object) as object
    if m.slideOrder.Count() = 0 then return groups
    ordered = []
    seen = {}
    for each key in m.slideOrder
        if type(key) <> "roString" and type(key) <> "String" then continue for
        if seen.DoesExist(key) then continue for
        for each group in groups
            if groupKey(group) = key then ordered.Push(group)
        end for
        seen[key] = true
    end for
    for each group in groups
        if not seen.DoesExist(groupKey(group)) then ordered.Push(group)
    end for
    return ordered
end function

function communityNotices() as object
    notices = []
    if not recent("community",600) then return notices
    data = m.snapshot.community
    if type(data) <> "roAssociativeArray" then return notices
    now = utcNow().AsSeconds()
    if type(data.notices) = "roArray"
        seen = {}
        normalize = CreateObject("roRegex","[^a-z0-9]+","i")
        for each item in data.notices
            if type(item) <> "roAssociativeArray" then continue for
            title = strOr(item.title).Trim()
            key = normalize.ReplaceAll(LCase(title)," ").Trim()
            if key = "" or seen.DoesExist(key) then continue for
            if epoch(strOr(item.starts)) <= now and epoch(strOr(item.expires)) > now
                seen[key] = true
                notices.Push({title:title, detail:strOr(item.detail)})
            end if
        end for
    end if
    if type(data.iss_passes) <> "roArray" or now - epoch(strOr(data.generated_at)) > 43200 then return notices
    today = Left(eastern(now).ToISOString(),10)
    for each period in ["morning","night"]
        passText = []
        for each pass in data.iss_passes
            if pass.date = today and pass.period = period and epoch(strOr(pass.end)) > now
                passText.Push(strOr(pass.time)+" ("+strOr(pass.direction)+")")
            end if
        end for
        if passText.Count() > 0
            title = "International Space Station visible over Norwood tonight!"
            if period = "morning" then title = "International Space Station visible over Norwood this morning!"
            notices.Push({title:title,detail:passText.Join("  •  ")+" · Look for a bright dot moving rapidly across the sky, weather permitting."})
        end if
    end for
    return notices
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
    if not recent("news",1800) then return headlines
    for each item in rows("news")
        title = strOr(item.title).Trim()
        stamp = epoch(strOr(item.date))
        if item.localVerified <> true or title = "" or stamp > now or now - stamp > 691200
            continue for
        end if
        source = sourceSuffix.Replace(strOr(item.source).Trim(), "")
        for each separator in [" - ", " – ", " — ", " | "]
            suffix = separator + source
            if Len(source) > 0 and LCase(Right(title, Len(suffix))) = LCase(suffix) then title = Left(title, Len(title)-Len(suffix)).Trim()
        end for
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
    noise = CreateObject("roRegex", "cancel(ed|led|lation)|postponed|executive session|^demo event$|last update was made|^zoom with a law librarian$|^closed today|^centers closed", "i")
    seen = {}
    now = utcNow().AsSeconds()
    today = Left(eastern(now).ToISOString(), 10)
    lastDay = Left(eastern(localEpoch(today, "12:00") + (m.eventDays-1)*86400).ToISOString(), 10)
    events = []
    inputs = []
    if recent("events",1800) then inputs.Append(rows("events"))
    regionalRows = []
    if recent("regional",1800) then regionalRows = rows("regional")
    for each item in regionalRows
        if item.start_date <> invalid and item.title <> invalid
            inputs.Push({title:item.title, start:{date:item.start_date,time:item.start_time},end:{date:strOr(item.end_date,item.start_date)},venue:item.venue,town:item.city,out_of_town:true,public_access:"public",publish_candidate:true})
        end if
    end for
    civic = invalid
    if recent("civic",1800) then civic = m.snapshot.civic
    if type(civic) = "roAssociativeArray" then civic = civic.notices
    if type(civic) <> "roArray" then civic = []
    for each item in civic
        if (item.kind = "meeting" or item.kind = "community_meeting") and item.cancelled <> true and item.status <> "cancelled" and item.date <> invalid and item.title <> invalid
            inputs.Push({title:item.title,start:{date:item.date,time:item.start_time},end:{date:item.date,time:item.end_time},venue:item.venue,town:"Norwood",public_access:"public",publish_candidate:true})
        end if
    end for
    access = CreateObject("roRegex", "^(public|ticketed_public|registration_required|public_registration_required|eligibility_applies)$", "i")
    civicKey = CreateObject("roRegex", "\\b(meeting|hearing|session)\\b", "i")
    for each item in inputs
        if item.start = invalid then continue for
        day = strOr(item.start.date)
        endDay = day
        endTime = ""
        if item.end <> invalid
            endDay = strOr(item.end.date,day)
            endTime = strOr(item.end.time)
        end if
        if day = "" or day > lastDay or endDay < today or item.publish_candidate = false or not access.IsMatch(strOr(item.public_access,"public")) then continue for
        title = strOr(item.title)
        if title = "" or noise.IsMatch(title) or noise.IsMatch(strOr(item.status)) or item.cancelled = true or item.category = "recovery" or item.category = "facility_reservation" then continue for
        venue = strOr(item.venue)
        hour = strOr(item.start.time)
        if day < today
            day = today
            hour = ""
        end if
        if day = today and endDay = today
            checkTime = strOr(endTime,hour)
            if checkTime <> "" and checkTime <> "00:00" and localEpoch(day,checkTime) < now then continue for
        end if
        key = day + "|" + LCase(civicKey.ReplaceAll(title, "").Trim()) + "|" + hour
        if seen.DoesExist(key) then continue for
        seen[key] = true
        prettyTime = ""
        if hour <> "" and hour <> "00:00" and item.all_day <> true and item.allDay <> true
            prettyTime = compactClockText(eastern(localEpoch(day,hour)))
            normalizeTime = CreateObject("roRegex", "[:.]00|[.\s]", "i")
            if Instr(1,normalizeTime.ReplaceAll(LCase(title),""),normalizeTime.ReplaceAll(LCase(prettyTime),"")) > 0 then prettyTime = ""
        end if
        if endDay > strOr(item.start.date) then title += " (through " + dateText(localEpoch(endDay,"12:00")) + ")"
        town = strOr(item.town)
        localTown = CreateObject("roRegex", "^(norwood|online|virtual|various|location varies|unknown|tbd|massachusetts|ma)\b", "i")
        regional = (item.out_of_town = true) or (town <> "" and not localTown.IsMatch(town)) or Instr(1,LCase(strOr(item.notes)),"out of town") = 1
        if Instr(1,LCase(title)," @ ") > 0 and Instr(1,strOr(item.source_id),"nps-athletics") = 1 then regional = true
        if regional
            title += " · Out of town"
            if town <> "" then title += " (" + town + ")"
        end if
        if venue <> "" and Instr(1,LCase(title),LCase(venue)) > 0 then venue = ""
        priority = "1"
        if Instr(1,LCase(venue),"town common") > 0 or Instr(1,LCase(venue),"norwood common") > 0 then priority = "0"
        if regional then priority = "2"
        if item.session_based = true and item.drop_in <> true and priority = "1" then priority = "15"
        events.Push({title:title,day:day,date:dateText(localEpoch(day,"12:00")),time:prettyTime,venue:venue,order:day+priority+strOr(hour,"99:99")})
    end for
    events.SortBy("order")
    return events
end function

function activeGiving() as object
    now = utcNow().AsSeconds()
    today = Left(eastern(now).ToISOString(), 10)
    giving = []
    if not recent("giving",1800) then return giving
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

 ' When a live feed arrives after the scheduled Hey placeholder was skipped,
' queue one fresh placeholder. Replace stale queued pages rather than append
' duplicates. Do not touch the current slide or the bounce page.
sub refreshHeyQueue()
    if not showSlide("hey") then return
    notices = heyNorwood()
    signature = FormatJson(notices)
    if signature = m.heySignature then return
    m.heySignature = signature
    pending = []
    hadPlaceholder = false
    for each queued in m.round
        if queued.kind = "hey"
            if queued.items = invalid and not hadPlaceholder
                pending.Push(queued)
                hadPlaceholder = true
            end if
        else
            pending.Push(queued)
        end if
    end for
    if notices.Count() > 0 and not hadPlaceholder
        fresh = [{kind:"hey",seconds:m.slideDurations.hey}]
        fresh.Append(pending)
        pending = fresh
    end if
    m.round = pending
end sub

function heyNorwood() as object
    now = utcNow().AsSeconds()
    today = Left(eastern(now).ToISOString(), 10)
    notices = communityNotices()
    parking = ""
    if recent("homepage",1800) then parking = strOr(m.snapshot.homepage)
    deadline = CreateObject("roRegex", "until April 1, ([0-9]{4})$", "i").Match(parking)
    if deadline.Count() > 1 and today <= deadline[1] + "-04-01"
        alreadyParking = false
        for each existingNotice in notices
            if LCase(strOr(existingNotice.title).Trim()) = LCase(parking.Trim()) then alreadyParking = true
        end for
        if not alreadyParking then notices.Push({title:parking, detail:"Town parking rules and exemption details at Norwood.ma"})
    end if
    if not recent("civic",1800) then return notices
    civic = m.snapshot.civic
    if civic = invalid then return notices
    if type(civic) = "roAssociativeArray" then civic = civic.notices
    if type(civic) <> "roArray" then return notices
    highlights = CreateObject("roRegex", "town meeting|select board|school committee|planning board|public hearing|zoning board", "i")
    suffix = CreateObject("roRegex", " meeting$", "i")
    normalized = CreateObject("roRegex", "[^a-z0-9]+", "i")
    timePattern = CreateObject("roRegex", "^([0-9]{1,2}):([0-9]{2})", "")
    seen = {}
    for each existing in notices
        key = normalized.ReplaceAll(LCase(suffix.Replace(strOr(existing.title), "")), " ").Trim()
        if key <> "" then seen[key] = true
    end for
    meetings = []
    for each notice in civic
        if notice.kind <> "meeting" and notice.kind <> "community_meeting" then continue for
        if notice.date <> today or notice.cancelled = true or notice.status = "cancelled" then continue for
        title = strOr(notice.title).Trim()
        if title = "" or Instr(1,LCase(title),"executive session") > 0 then continue for
        if notice.kind <> "community_meeting" and notice.highlight <> true and not highlights.IsMatch(title) then continue for
        timeMatch = timePattern.Match(strOr(notice.start_time))
        if timeMatch.Count() <> 3 then continue for
        startTime = localEpoch(today, Right("0" + timeMatch[1], 2) + ":" + timeMatch[2])
        if now >= startTime + 3600 then continue for
        titleKey = normalized.ReplaceAll(LCase(suffix.Replace(title, "")), " ").Trim()
        key = titleKey + "|" + startTime.ToStr()
        if seen.DoesExist(key) or seen.DoesExist(titleKey) then continue for
        seen[key] = true
        meetings.Push({title:title, detail:"Today  •  " + compactClockText(eastern(startTime)), order:startTime})
    end for
    meetings.SortBy("order")
    for each meeting in meetings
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
                alerts.Push({title:title, summary:strOr(alert.summary), detail:strOr(alert.source, "Norwood.ma local alerts") + " | Until " + dateText(epoch(strOr(alert.expires))) + " " + compactClockText(eastern(epoch(strOr(alert.expires))))})
            end if
        end for
    end if
    if m.snapshot.weather <> invalid
        response = m.snapshot.weather
        if response.features <> invalid
            for each feature in response.features
                p = feature.properties
                if p = invalid then continue for
                if p.status <> "Actual" or p.messageType = "Cancel" or epoch(strOr(p.expires)) <= now then continue for
                ' CAP expires is the message expiry (often the next update), not
                ' necessarily the end of the weather hazard. Never display it as
                ' the hazard end when the official ends timestamp is provided.
                ending = epoch(strOr(p.ends))
                if ending <= 0 then ending = epoch(strOr(p.expires))
                if ending <= now then continue for
                effective = epoch(strOr(p.effective))
                if effective > now then continue for
                title = strOr(p.event).Trim()
                if title = "" then continue for
                key = LCase(title)
                if seen.DoesExist(key) then continue for
                seen[key] = true
                detail = strOr(p.senderName, "National Weather Service") + " | Until " + dateText(ending) + " " + compactClockText(eastern(ending))
                headline = strOr(p.headline).Trim()
                if LCase(headline) = LCase(title) then headline = ""
                expanded = headline + " " + strOr(p.description) + " " + strOr(p.instruction)
                alerts.Push({title:title, summary:strOr(p.headline), expanded:expanded.Trim(), detail:detail})
            end for
        end if
    end if
    if recent("river",7200) and m.snapshot.river <> invalid
        if m.snapshot.river.features <> invalid
            for each feature in m.snapshot.river.features
                p = feature.properties
                if p = invalid then continue for
                if p.parameter_code <> "00065" then continue for
                height = numberOrInvalid(p.value)
                if height = invalid then continue for
                stamp = epoch(strOr(p.time))
                if stamp <= 0 or stamp > now or now - stamp >= 7200 then continue for
                if height >= 8
                    alerts.Push({title:"Neponset River at action stage", summary:FormatJson(height) + " ft · Action stage 8 ft", detail:"USGS · Pleasant Street gauge"})
                end if
            end for
        end if
    end if
    messages = []
    for each alert in alerts
        line = alert.title
        ' Keep the crawl brief and avoid unsupported glyphs on older Rokus.
        ' Detailed official wording remains on the separate alert pages.
        if alert.detail <> "" then line += " | " + alert.detail
        ' Use a Latin-1 centered dot in the crawl after normalizing other
        ' alert typography; keep the detail page's sanitization unchanged.
        crawlLine = CreateObject("roRegex", " [|] ", "").ReplaceAll(alertAscii(line)," · ")
        messages.Push(crawlLine)
    end for
    content = messages.Join("          ·          ")
    signature = FormatJson(alerts)
    if signature <> m.alertKey
        m.alertKey = signature
        m.alertText = content
        m.alertRows = alerts
        if content = "" then m.shownAlert = ""
        syncAlertFooter()
        if m.slide.kind <> "station" then layoutSafe()
        m.alertDetailsPending = true
        print "Norwood alert changed; slide:"; m.slide.kind
    end if
end sub


function alertAscii(value as string) as string
    for each glyph in ["·","•","◆"]
        value = CreateObject("roRegex", glyph, "").ReplaceAll(value," | ")
    end for
    for each glyph in ["–","—"]
        value = CreateObject("roRegex", glyph, "").ReplaceAll(value,"-")
    end for
    for each glyph in ["‘","’"]
        value = CreateObject("roRegex", glyph, "").ReplaceAll(value,"'")
    end for
    for each glyph in ["“","”"]
        value = CreateObject("roRegex", glyph, "").ReplaceAll(value,Chr(34))
    end for
    return value
end function

' Retain alert data while the station animation is active. Neither the
' ticker label nor its translation is touched until an eligible slide.
sub syncAlertFooter()
    if m.slide.kind = "station" or m.slide.kind = "alerts"
        m.alertGroup.visible = false
        return
    end if
    if m.alertText = ""
        m.alertGroup.visible = false
        return
    end if
    applyAlertCrawlLayout()
    if not m.alertGroup.visible or m.ticker.text <> m.alertText
        m.ticker.text = m.alertText
        m.tickerDistance = 0
        m.ticker.translation = [1920,m.alertCrawlY]
        m.alertStart = m.session.TotalMilliseconds() / 1000
    end if
    m.alertGroup.visible = true
end sub

' Apply dimensions on an eligible slide only; the station/bounce page never
' touches these nodes. Keep the same bottom edge and scroll speed.
sub applyAlertCrawlLayout()
    if m.appliedCrawlHeight = m.alertCrawlHeight and m.appliedCrawlFontSize = m.alertCrawlFontSize then return
    m.alertCrawlY = 1026-m.alertCrawlHeight
    m.alertGroup.clippingRect = [m.safeLeft,m.alertCrawlY,m.safeWidth,m.alertCrawlHeight]
    m.alertBar.translation = [m.safeLeft,m.alertCrawlY]
    m.alertBar.height = m.alertCrawlHeight
    m.ticker.height = m.alertCrawlHeight
    key = m.alertCrawlFontSize.ToStr()+"b"
    font = m.fonts[key]
    if font = invalid
        font = CreateObject("roSGNode","Font")
        font.uri = "font:BoldSystemFontFile"
        font.size = m.alertCrawlFontSize
        m.fonts[key] = font
    end if
    m.ticker.font = font
    m.tickerDistance = 0
    m.appliedCrawlHeight = m.alertCrawlHeight
    m.appliedCrawlFontSize = m.alertCrawlFontSize
end sub
