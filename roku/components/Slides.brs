function label(parent as object, text as string, x as float, y as float, w as float, h as float, size as integer, color as string, strong = false as boolean, lines = 1 as integer) as object
    node = CreateObject("roSGNode", "Label")
    node.translation = [x,y]
    node.width = w
    node.height = h
    node.color = color
    node.vertAlign = "center"
    node.wrap = lines > 1
    node.maxLines = lines
    key = size.ToStr()
    if strong then key += "b"
    font = m.fonts[key]
    if font = invalid
        font = CreateObject("roSGNode", "Font")
        font.uri = "font:SystemFontFile"
        if strong then font.uri = "font:BoldSystemFontFile"
        font.size = size
        m.fonts[key] = font
    end if
    node.font = font
    node.text = text
    parent.AppendChild(node)
    return node
end function

function block(parent as object, x as float, y as float, w as float, h as float, color as string) as object
    node = CreateObject("roSGNode", "Rectangle")
    node.translation = [x,y]
    node.width = w
    node.height = h
    node.color = color
    parent.AppendChild(node)
    return node
end function

function picture(parent as object, uri as string, x as float, y as float, w as float, h as float, mode = "scaleToFit" as string) as object
    poster = CreateObject("roSGNode", "Poster")
    poster.translation = [x,y]
    poster.width = w
    poster.height = h
    poster.loadWidth = Int(w)
    poster.loadHeight = Int(h)
    poster.loadDisplayMode = mode
    poster.uri = uri
    parent.AppendChild(poster)
    return poster
end function

 ' A group keeps the local image visible while the remote Poster loads.
function brandPicture(parent as object, fallback as string, uri as string, x as float, y as float, w as float, h as float) as object
    group = CreateObject("roSGNode", "Group")
    group.translation = [x,y]
    parent.AppendChild(group)
    localPoster = picture(group,fallback,0,0,w,h)
    remotePoster = picture(group,uri,0,0,w,h)
    remotePoster.visible = false
    refreshBrandPicture(group,uri)
    return group
end function

sub refreshBrandPicture(group as object, uri as string)
    localPoster = group.GetChild(0)
    remotePoster = group.GetChild(1)
    if remotePoster.uri <> uri
        localPoster.visible = true
        remotePoster.visible = false
        remotePoster.uri = uri
    else if uri <> "" and remotePoster.loadStatus = "ready"
        if localPoster.visible then localPoster.visible = false
        if not remotePoster.visible then remotePoster.visible = true
    else
        if not localPoster.visible then localPoster.visible = true
        if remotePoster.visible then remotePoster.visible = false
    end if
end sub

sub resizeBrandPicture(group as object, size as integer)
    for i = 0 to 1
        poster = group.GetChild(i)
        if poster.width <> size
            poster.width = size
            poster.height = size
        end if
    end for
end sub

sub clear(parent as object)
    count = parent.GetChildCount()
    if count > 0 then parent.RemoveChildrenIndex(count, 0)
end sub

sub drawSlide()
    clear(m.body)
    kind = m.slide.kind
    syncAlertFooter()
    m.photoCredit = invalid
    if kind <> "station"
        m.bounceBodies = invalid
        m.bounceNodes = invalid
        m.bounceClockLabel = invalid
    end if
    m.header.visible = kind <> "station" and kind <> "photo"
    m.qr.visible = m.header.visible
    m.eventQR.visible = kind = "events" or kind = "alerts"
    if kind = "alerts"
        m.eventQR.text = "Scan for more info:"
    else
        m.eventQR.text = "Scan for more information"
    end if
    m.progress.visible = m.header.visible
    if kind = "photo" or kind = "alerts"
        m.template.uri = ""
    else
        reveal = false
        if kind = "trivia" and m.slide.reveal then reveal = true
        photo = nextRemoteBackground(reveal)
        url = ""
        if photo <> invalid then url = safeImageUrl(photo.url)
        if url <> ""
            m.template.opacity = 0.24
            m.template.loadWidth = 960
            m.template.loadHeight = 540
            m.template.loadDisplayMode = "scaleToZoom"
            if m.template.uri <> url then m.template.uri = url
        else
            index = nextBackground(reveal)
            m.template.opacity = 1
            if index >= 0 then m.template.uri = "pkg:/images/background-" + index.ToStr() + ".jpg"
        end if
    end if
    m.canvas.translation = [0,0]
    if kind = "news" or kind = "giving"
        if kind = "news"
            slideHeading("LOCAL NEWS", "Norwood headlines", 47)
        else
            slideHeading("SUPPORT OUR COMMUNITY", "Current & upcoming fundraisers", 47)
        end if
        renderBoard(m.slide.items, kind)
    else if kind = "alerts" or kind = "hey"
        renderNotices()
    else if kind = "events"
        renderEvents(m.slide.items)
    else if kind = "trivia"
        slideHeading("NORWOOD TRIVIA", "", 77)
        renderTrivia()
    else if kind = "weather"
        renderWeatherSlide()
    else if kind = "dinner"
        slideHeading("DINNER SPINNER", "", 80)
        label(m.body, "Can’t decide what to eat?", 80, 222, 940, 210, 78, m.colors.white, true, 2)
        renderDinner()
    else if kind = "photo"
        renderPhoto(m.slide.item)
    else if kind = "transit"
        renderTransit()
    else if kind = "custom"
        renderCustom()
    else if kind = "station"
        logo = brandPicture(m.body, "pkg:/images/bounce-logo.png", m.branding.logoImageUrl, 200, 200, 374, 106)
        qr = brandPicture(m.body, "pkg:/images/bounce-qr.png", m.branding.qrImageUrl, 1300, 700, m.stationQrSize, m.stationQrSize)
        edge = Rnd(4)
        pace = m.stationMotionPercent / 100.0
        m.bounceNodes = [logo, qr]
        m.bounceBodies = [
            startBounce(logo,374,106,1026,edge,5*pace,3*pace)
            startBounce(qr,m.stationQrSize,m.stationQrSize,1026,(edge+1) mod 4+1,3*pace,2*pace)
        ]
        m.bounceClockLabel = invalid
        if m.stationClockEnabled
            clockPlate = CreateObject("roSGNode", "Group")
            m.body.AppendChild(clockPlate)
            picture(clockPlate, "pkg:/images/bounce-clock.png", 0,0,368,112)
            m.bounceClockLabel = label(clockPlate, clockText(eastern(utcNow().AsSeconds())), 0, 0, 368, 112, 74, m.colors.gold, true)
            m.bounceClockLabel.horizAlign = "center"
            m.bounceNodes.Push(clockPlate)
            m.bounceBodies.Push(startBounce(clockPlate,368,112,1026,edge mod 4+1,4*pace,3.5*pace))
        end if
        m.bouncePairs = {}
        m.bounceTime = m.session.TotalMilliseconds()
        m.bounceClockText = ""
    end if
    layoutSafe()
end sub

sub slideHeading(eyebrow as string, title as string, x as integer)
    label(m.body, eyebrow, x, 135, 1720 - x, 50, 33, m.colors.gold, true)
    if title <> "" then label(m.body, title, x, 187, 1720 - x, 92, 68, m.colors.white, true)
end sub

function tvTextWidth(value as string, size as integer, strong = true as boolean) as float
    ' Estimate layout without asking SceneGraph to synchronously measure the font.
    ' This is conservative for all caps and wide letters; label wrapping remains enabled.
    units = 0.0
    for i = 1 to Len(value)
        ch = Mid(value,i,1)
        if Instr(1," .,:;!ilI|'’",ch) > 0
            units += 0.34
        else if Instr(1,"MW@%&QO",ch) > 0
            units += 0.90
        else if ch = UCase(ch) and ch <> LCase(ch)
            units += 0.72
        else
            units += 0.60
        end if
    end for
    if strong then units *= 1.06
    return units * size
end function

function tvWrap(value as string, width as float, size as integer, strong = true as boolean) as object
    clean = CreateObject("roRegex", Chr(92) + "s+", "").ReplaceAll(value, " ").Trim()
    output = []
    line = ""
    for each word in clean.Tokenize(" ")
        proposed = word
        if line <> "" then proposed = line + " " + word
        if line <> "" and tvTextWidth(proposed,size,strong) > width
            output.Push(line)
            line = word
        else
            line = proposed
        end if
        while tvTextWidth(line,size,strong) > width and Len(line) > 1
            cut = Len(line)-1
            while cut > 1 and tvTextWidth(Left(line,cut),size,strong) > width
                cut -= 1
            end while
            output.Push(Left(line,cut))
            line = Mid(line,cut+1)
        end while
    end for
    if line <> "" then output.Push(line)
    if output.Count() = 0 then output.Push("")
    return output
end function

function fitText(value as string, width as float, height as float, preferred as integer, floorSize as integer, strong = true as boolean) as object
    size = preferred
    lines = tvWrap(value,width,size,strong)
    while lines.Count()*size*1.24 > height and size > floorSize
        size -= 2
        lines = tvWrap(value,width,size,strong)
    end while
    return {size:size,lines:lines}
end function

function eventTitleWidth(item as object, size as integer) as float
    width = 1920 - 2*m.eventsInset - 186 - 16
    if item.time <> "" then width -= tvTextWidth(item.time,Int(size*.82),false) + 28
    return width
end function

function eventRowHeight(item as object, size as integer) as integer
    lines = tvWrap(item.title,eventTitleWidth(item,size),size)
    return Int(lines.Count()*size*1.22 + 4)
end function

sub renderBoard(items as object, kind as string)
    maxHeight = 570
    height = maxHeight / Int((items.Count() + 1) / 2)
    for i = 0 to items.Count() - 1
        x = 47 + (i mod 2) * 942
        width = 884
        if items.Count() = 1 then width = 1826
        y = 302 + Int(i / 2) * height
        item = items[i]
        fitted = fitText(item.title,width,height-65,47,18)
        label(m.body, fitted.lines.Join(Chr(10)), x, y + 8, width, height - 65, fitted.size, m.colors.white, true, fitted.lines.Count())
        label(m.body, item.detail, x, y + height - 50, width, 39, 29, m.colors.soft)
        block(m.body, x, y + height - 4, width, 2, m.colors.line)
    end for
    action = "More news at Norwood.ma →"
    if kind = "giving" then action = "Scan for Fundraising & Giving on Norwood.ma →"
    cta = label(m.body, action, 64, 967, 1695, 56, 32, m.colors.gold, true)
    cta.horizAlign = "right"
end sub

sub renderEvents(items as object)
    left = m.eventsInset
    slideHeading("AROUND TOWN", "Upcoming Events", left)
    width = 1920 - 2 * left
    dateWidth = 186
    titleX = left + dateWidth + 16
    size = 30
    while size > 24
        total = 275
        lastDay = ""
        for each item in items
            if lastDay <> "" and item.day <> lastDay then total += 4
            total += eventRowHeight(item,size)
            lastDay = item.day
        end for
        if total <= 911 then exit while
        size -= 1
    end while
    y = 275
    day = ""
    for each item in items
        if day <> item.day
            if day <> "" then y += 4
            label(m.body, item.date, left, y, dateWidth, Int(size*1.22)+4, 25, m.colors.gold, true)
            day = item.day
        end if
        titleWidth = eventTitleWidth(item,size)
        lines = tvWrap(item.title,titleWidth,size)
        rowHeight = eventRowHeight(item,size)
        label(m.body, lines.Join(Chr(10)), titleX, y, titleWidth, rowHeight, size, m.colors.white, true, lines.Count())
        if item.time <> ""
            timeSize = Int(size*.82)
            timeWidth = tvTextWidth(item.time,timeSize,false)+8
            timeLabel = label(m.body,item.time,left+width-timeWidth,y,timeWidth,Int(size*1.22)+4,timeSize,m.colors.soft)
            timeLabel.horizAlign = "right"
        end if
        if lines.Count() = 1 and item.venue <> ""
            venue = " · " + item.venue
            used = tvTextWidth(item.title,size,true)
            venueWidth = tvTextWidth(venue,Int(size*.78),false)
            if used+venueWidth+24 <= titleWidth
                label(m.body,venue,titleX+used+12,y,venueWidth+12,rowHeight,Int(size*.78),m.colors.soft)
            end if
        end if
        y += rowHeight
    end for
end sub

sub renderTrivia()
    q = m.question
    if q = invalid or q.a = invalid or q.a.Count() <> 4 then return
    answerIndex = numberOrInvalid(q.c)
    if answerIndex = invalid then return
    if answerIndex < 0 or answerIndex > 3 or answerIndex <> Int(answerIndex) then return
    answerIndex = Int(answerIndex)
    fitted = fitText(strOr(q.q),1760,214,83,22)
    label(m.body, fitted.lines.Join(Chr(10)), 77, 210, 1760, 214, fitted.size, m.colors.white, true, fitted.lines.Count())
    for i = 0 to 3
        x = 77 + (i mod 2) * 895
        y = 451 + Int(i / 2) * 177
        ink = m.colors.white
        fill = "0xFFFFFF18"
        if m.slide.reveal and i = answerIndex
            ink = m.colors.navy
            fill = m.colors.gold
        end if
        block(m.body, x, y, 868, 151, fill)
        answer = Mid("ABCD", i + 1, 1) + ". " + strOr(q.a[i])
        fitted = fitText(answer,809,133,54,20,false)
        label(m.body, fitted.lines.Join(Chr(10)), x + 29, y + 8, 809, 133, fitted.size, ink, false, fitted.lines.Count())
    end for
    note = "Answer revealed shortly."
    if m.slide.reveal then note = strOr(q.fact, strOr(q.a[answerIndex])) + "  •  Play more at www.Norwood.ma"
    fitted = fitText(note,1760,154,42,18,false)
    label(m.body, fitted.lines.Join(Chr(10)), 77, 793, 1760, 154, fitted.size, m.colors.soft, false, fitted.lines.Count())
end sub

sub renderWeatherHeader()
    clear(m.weatherHeader)
    p = invalid
    if recent("current", 900) then p = m.snapshot.current.properties
    conditions = ""
    temperature = ""
    now = utcNow().AsSeconds()
    tempC = invalid
    if p <> invalid and p.temperature <> invalid
        if now - epoch(strOr(p.timestamp)) < 7200 then tempC = numberOrInvalid(p.temperature.value)
    end if
    if tempC <> invalid
        temperature = nearestInt(tempC * 9 / 5 + 32).ToStr() + "°F"
        conditions = strOr(p.textDescription, "Norwood")
    else if recent("backup", 900) and m.snapshot.backup.current <> invalid
        current = m.snapshot.backup.current
        tempF = numberOrInvalid(current.temperature_2m)
        code = numberOrInvalid(current.weather_code)
        if tempF <> invalid and code <> invalid
            temperature = nearestInt(tempF).ToStr() + "°F"
            conditions = describeWeather(Int(code))
        end if
    end if
    ' Center the complete weather group in the space between the actual logo
    ' and the right-aligned clock text, rather than using fixed columns.
    leftEdge = m.safeLeft + 374 + 30
    rightEdge = m.safeRight - tvTextWidth(m.clockValue,58,true) - 42
    if rightEdge < 1400 then rightEdge = 1400
    available = rightEdge - leftEdge
    if temperature <> ""
        night = not localDaylight(now)
        iconWidth = 73
        gap = 18
        tempWidth = Int(tvTextWidth(temperature,58,true)) + 10
        maxCondition = available - iconWidth - tempWidth - gap*2
        conditionWidth = Int(tvTextWidth(conditions,34,false)) + 12
        if conditionWidth > maxCondition then conditionWidth = Int(maxCondition)
        fitted = fitText(conditions,conditionWidth-8,80,34,22,false)
        groupWidth = iconWidth + tempWidth + conditionWidth + gap*2
        x = leftEdge + (available - groupWidth)/2
        picture(m.weatherHeader, "pkg:/images/" + weatherIcon(conditions,night) + ".png", x, 40, iconWidth, 73)
        x += iconWidth + gap
        label(m.weatherHeader, temperature, x, 36, tempWidth, 81, 58, m.colors.gold, true)
        x += tempWidth + gap
        label(m.weatherHeader, fitted.lines.Join(Chr(10)), x, 36, conditionWidth, 81, fitted.size, m.colors.white, false, fitted.lines.Count())
    else
        node = label(m.weatherHeader, "Norwood weather unavailable", leftEdge, 36, available, 81, 30, m.colors.soft)
        node.horizAlign = "center"
    end if
end sub

function solarToday() as dynamic
    today = Left(eastern(utcNow().AsSeconds()).ToISOString(),10)
    data = m.snapshot.community
    if type(data) = "roAssociativeArray"
        if type(data.astronomy) = "roArray"
            for each item in data.astronomy
                if type(item) <> "roAssociativeArray" then continue for
                if strOr(item.date) = today
                    riseTime = epoch(strOr(item.sunrise))
                    setTime = epoch(strOr(item.sunset))
                    if riseTime > 0 and setTime > riseTime then return item
                end if
            end for
        end if
    end if
    backup = m.snapshot.backup
    if type(backup) = "roAssociativeArray"
        d = backup.daily
        if type(d) = "roAssociativeArray"
            if type(d.time) = "roArray" and type(d.sunrise) = "roArray" and type(d.sunset) = "roArray"
                for i = 0 to d.time.Count()-1
                    if i >= d.sunrise.Count() or i >= d.sunset.Count() then exit for
                    if d.time[i] <> today then continue for
                    riseText = strOr(d.sunrise[i])
                    setText = strOr(d.sunset[i])
                    if Len(riseText) < 16 or Len(setText) < 16 then continue for
                    if Left(riseText,10) <> today or Left(setText,10) <> today then continue for
                    riseSeconds = localEpoch(today,Mid(riseText,12,5))
                    setSeconds = localEpoch(today,Mid(setText,12,5))
                    if riseSeconds <= 0 or setSeconds <= riseSeconds then continue for
                    rise = utcNow()
                    rise.FromSeconds(riseSeconds)
                    setting = utcNow()
                    setting.FromSeconds(setSeconds)
                    return {sunrise:rise.ToISOString(),sunset:setting.ToISOString(),moon_phase:""}
                end for
            end if
        end if
    end if
    return invalid
end function

function localDaylight(now as double) as boolean
    sun = solarToday()
    if sun <> invalid
        rise = epoch(strOr(sun.sunrise))
        setting = epoch(strOr(sun.sunset))
        if rise > 0 and setting > rise then return now >= rise and now < setting
    end if
    backup = m.snapshot.backup
    if recent("backup",900) and type(backup) = "roAssociativeArray" and backup.current <> invalid
        dayFlag = numberOrInvalid(backup.current.is_day)
        if dayFlag <> invalid then return dayFlag = 1
    end if
    forecast = m.snapshot.forecast
    if type(forecast) = "roAssociativeArray" and forecast.properties <> invalid
        if type(forecast.properties.periods) = "roArray"
            for each period in forecast.properties.periods
                if now >= epoch(strOr(period.startTime)) and now < epoch(strOr(period.endTime)) then return period.isDaytime = true
            end for
        end if
    end if
    ' A local-time fallback is used only if the live solar and forecast sources
    ' are unavailable. It prevents nighttime clear skies from showing the sun.
    localClock = eastern(now)
    month = localClock.GetMonth()
    rises = [7,7,7,6,6,5,5,6,6,7,7,7]
    sets = [17,17,19,20,20,21,21,20,19,18,17,16]
    return localClock.GetHours() >= rises[month-1] and localClock.GetHours() < sets[month-1]
end function

function weatherIcon(description as string, night = false as boolean) as string
    text = LCase(description)
    if Instr(1,text,"thunder") > 0 then return "storm"
    if Instr(1,text,"snow") > 0 or Instr(1,text,"sleet") > 0 then return "snow"
    if Instr(1,text,"rain") > 0 or Instr(1,text,"shower") > 0 or Instr(1,text,"drizzle") > 0 then return "rain"
    if Instr(1,text,"fog") > 0 or Instr(1,text,"haze") > 0 then return "fog"
    if Instr(1,text,"partly") > 0 or Instr(1,text,"mostly sunny") > 0 or Instr(1,text,"mostly clear") > 0
        if night then return "partly-night"
        return "partly-day"
    end if
    if Instr(1,text,"cloud") > 0 or Instr(1,text,"overcast") > 0 then return "cloud"
    if night then return "moon"
    return "sun"
end function

function describeWeather(code as integer) as string
    if code = 0 then return "Clear"
    if code = 1 or code = 2 then return "Partly cloudy"
    if code = 3 then return "Overcast"
    if code = 45 or code = 48 then return "Fog"
    if (code >= 71 and code <= 77) or code = 85 or code = 86 then return "Snow"
    if code >= 95 then return "Thunderstorms"
    return "Rain"
end function

sub renderWeatherSlide()
    slideHeading("FIVE-DAY FORECAST • 02062", "Norwood Weather", 77)
    renderWeather()
    m.weatherSlideDay = Left(eastern(utcNow().AsSeconds()).ToISOString(),10)
    m.weatherSlideDirty = false
end sub

sub renderWeather()
    periods = []
    nws = false
    forecastSnapshot = m.snapshot.forecast
    values = invalid
    if recent("forecast",1800) and type(forecastSnapshot) = "roAssociativeArray"
        if type(forecastSnapshot.properties) = "roAssociativeArray" then values = forecastSnapshot.properties.periods
    end if
    if type(values) = "roArray"
        if values <> invalid
            now = utcNow().AsSeconds()
            for i = 0 to values.Count() - 1
                p = values[i]
                if p = invalid then continue for
                highTemp = numberOrInvalid(p.temperature)
                if p.isDaytime <> true or epoch(strOr(p.endTime)) <= now or highTemp = invalid
                    continue for
                end if
                low = ""
                if i + 1 < values.Count()
                    if values[i+1] <> invalid and values[i+1].isDaytime = false
                        lowTemp = numberOrInvalid(values[i+1].temperature)
                        if lowTemp <> invalid then low = "Low " + nearestInt(lowTemp).ToStr() + "°"
                    end if
                end if
                periods.Push({day:strOr(p.name), temp:nearestInt(highTemp).ToStr() + "°", low:low, condition:strOr(p.shortForecast)})
                if periods.Count() = 5 then exit for
            end for
            nws = periods.Count() > 0
        end if
    end if
    data = invalid
    backupSnapshot = m.snapshot.backup
    if not nws and recent("backup",1800) and type(backupSnapshot) = "roAssociativeArray" then data = backupSnapshot.daily
    if type(data) = "roAssociativeArray"
        if data.time <> invalid and data.weather_code <> invalid and data.temperature_2m_max <> invalid and data.temperature_2m_min <> invalid
            for i = 0 to data.time.Count() - 1
                if i >= data.temperature_2m_max.Count() or i >= data.temperature_2m_min.Count() or i >= data.weather_code.Count() then exit for
                highTemp = numberOrInvalid(data.temperature_2m_max[i])
                lowTemp = numberOrInvalid(data.temperature_2m_min[i])
                code = numberOrInvalid(data.weather_code[i])
                day = strOr(data.time[i])
                if highTemp = invalid or lowTemp = invalid or code = invalid or day < Left(eastern(utcNow().AsSeconds()).ToISOString(),10) then continue for
                periods.Push({day:dateText(localEpoch(day, "12:00")), temp:nearestInt(highTemp).ToStr()+"°", low:"Low "+nearestInt(lowTemp).ToStr()+"°", condition:describeWeather(Int(code))})
            end for
        end if
    end if
    for i = 0 to periods.Count() - 1
        card = periods[i]
        x = 77 + i * 356
        block(m.body, x, 278, 337, 330, "0x0A2744BB")
        centerLabel(card.day, x, 288, 337, 52, 37, true)
        picture(m.body, "pkg:/images/" + weatherIcon(card.condition) + ".png", x+122, 340, 93, 93)
        centerLabel(card.temp, x, 430, 337, 77, 68, true)
        conditionFit = fitText(card.condition,310,49,26,17,false)
        centerLabel(conditionFit.lines.Join(Chr(10)),x,507,337,49,conditionFit.size,false,conditionFit.lines.Count())
        centerLabel(card.low, x, 555, 337, 44, 29, false)
    end for
    source = "Forecast: Open-Meteo"
    if nws then source = "Forecast: National Weather Service"
    if periods.Count() = 0 then source = "Forecast temporarily unavailable"
    label(m.body, source, 77, 612, 1750, 35, 22, m.colors.soft)
    ' Owner-approved layout: one combined lower panel, with astronomy on the
    ' left and river conditions on the right, divided vertically.
    block(m.body, 77, 656, 1760, 264, "0x0A2744BB")
    block(m.body, 821, 675, 2, 221, m.colors.line)
    label(m.body, "SUN & MOON", 102, 670, 680, 44, 30, m.colors.gold, true)
    sun = solarToday()
    rise = "Unavailable"
    sets = "Unavailable"
    phase = "Unavailable"
    if sun <> invalid
        rise = compactClockText(eastern(epoch(sun.sunrise)))
        sets = compactClockText(eastern(epoch(sun.sunset)))
        phase = strOr(sun.moon_phase,"Unavailable")
    end if
    picture(m.body,"pkg:/images/sunrise.png",102,722,43,43)
    label(m.body,"Sunrise",156,722,174,43,30,m.colors.soft)
    label(m.body,rise,330,722,450,43,34,m.colors.white,true)
    picture(m.body,"pkg:/images/sunset.png",102,770,43,43)
    label(m.body,"Sunset",156,770,174,43,30,m.colors.soft)
    label(m.body,sets,330,770,450,43,34,m.colors.white,true)
    label(m.body,"Moon phase",156,818,174,43,30,m.colors.soft)
    phaseFit = fitText(phase,450,55,32,22,true)
    label(m.body,phaseFit.lines.Join(Chr(10)),330,818,450,55,phaseFit.size,m.colors.white,true,phaseFit.lines.Count())
    label(m.body, "NEPONSET RIVER · PLEASANT STREET", 850, 670, 950, 44, 30, m.colors.gold, true)
    height = invalid
    flow = invalid
    stamp = 0#
    flowStamp = 0#
    now = utcNow().AsSeconds()
    ' Keep the last reported value for up to seven days, but never represent
    ' it as current when the gauge has stopped reporting. Flood alert logic
    ' elsewhere continues to require a recent observation.
    snapshot = m.snapshot.river
    if type(snapshot) = "roAssociativeArray" and snapshot.features <> invalid
        for each feature in snapshot.features
            p = feature.properties
            if p = invalid then continue for
            readingValue = numberOrInvalid(p.value)
            observed = epoch(strOr(p.time))
            if readingValue = invalid or observed <= 0 or observed > now or now - observed > 604800 then continue for
            if p.parameter_code = "00065" and observed > stamp
                height = readingValue
                stamp = observed
            end if
            if p.parameter_code = "00060" and observed > flowStamp
                flow = readingValue
                flowStamp = observed
            end if
        end for
    end if
    samples = rows("history")
    ' If the latest-reading request failed, the most recent historical gauge
    ' observation is an equivalent height reading, with its own timestamp.
    for each point in samples
        observed = epoch(strOr(point.time))
        if observed > stamp and observed <= now and now-observed <= 604800
            readingValue = numberOrInvalid(point.height)
            if readingValue <> invalid
                height = readingValue
                stamp = observed
            end if
        end if
    end for
    reading = "Height unavailable"
    if height <> invalid then reading = FormatJson(nearestInt(height*100)/100.0) + " ft"
    if flow <> invalid and (stamp = 0 or Abs(flowStamp-stamp) <= 7200)
        reading += "  •  " + nearestInt(flow).ToStr() + " cfs"
    end if
    trend = "Trend unavailable"
    if height <> invalid
        prev = invalid
        for each point in samples
            if epoch(point.time) <= stamp-86400 then prev = point.height
        end for
        if prev <> invalid and now-stamp <= 7200
            trend = "Steady"
            if height-prev > .05 then trend = "Rising"
            if height-prev < -.05 then trend = "Falling"
        end if
    end if
    reading += "  •  " + trend
    readingFit = fitText(reading,950,45,34,23,true)
    label(m.body,readingFit.lines.Join(Chr(10)),850,720,950,45,readingFit.size,m.colors.white,true,readingFit.lines.Count())
    if samples.Count() > 1 then renderRiverChart(samples)
    caption = "USGS provisional · Action stage 8 ft"
    if stamp > 0
        if now-stamp > 7200
            caption = "Last reading (stale): " + dateText(stamp) + " " + compactClockText(eastern(stamp))
        else
            caption += " · " + compactClockText(eastern(stamp))
        end if
    end if
    label(m.body,caption,850,867,950,42,23,m.colors.soft)
end sub

sub renderRiverChart(samples as object)
    if samples.Count() < 2 then return
    low = samples[0].height
    high = low
    start = epoch(samples[0].time)
    duration = epoch(samples.Peek().time) - start
    if duration <= 0 then return
    for each point in samples
        if point.height < low then low = point.height
        if point.height > high then high = point.height
    end for
    ' The official USGS action stage for 01105000 is 8 ft (minor flood 9 ft).
    ' Include the threshold in the SAME vertical scale as the observations.
    actionStage = 8.0
    if low > actionStage then low = actionStage
    if high < actionStage then high = actionStage
    padding = (high-low)*.05
    if padding < .04 then padding = .04
    low -= padding
    high += padding
    span = high - low
    label(m.body, "7-DAY RIVER HEIGHT", 850, 771, 400, 33, 23, m.colors.soft, true)
    actionColor = "0xFF927AFF"
    label(m.body, "8 ft · Action stage", 850, 808, 400, 32, 23, actionColor)
    actionY = 853 - (actionStage-low)/span*68
    for dashX = 1260 to 1780 step 20
        block(m.body,dashX,actionY,10,2,actionColor)
    end for
    ' Calendar-day hashes, positioned by real elapsed time, including DST.
    block(m.body,1260,855,530,1,m.colors.soft)
    dayStart = Left(eastern(start).ToISOString(),10)
    noon = epoch(dayStart+"T12:00:00Z")
    dayClock = utcNow()
    for dayOffset = 0 to 8
        dayClock.FromSeconds(noon+dayOffset*86400)
        boundary = localEpoch(Left(dayClock.ToISOString(),10),"00:00")
        if boundary >= start and boundary <= start+duration
            tickX = 1260 + (boundary-start)/duration*530
            block(m.body,tickX,855,2,8,m.colors.soft)
        end if
    end for
    lastX = 1260
    lastY = 853 - (samples[0].height - low) / span * 68
    for i = 1 to samples.Count() - 1
        x = 1260 + (epoch(samples[i].time) - start) / duration * 530
        y = 853 - (samples[i].height - low) / span * 68
        dist = Sqr((x-lastX)^2 + (y-lastY)^2)
        node = block(m.body, lastX, lastY, dist, 3, m.colors.gold)
        if x > lastX then node.rotation = -Atn((y-lastY)/(x-lastX))
        lastX = x
        lastY = y
    end for
end sub

sub centerLabel(text as string, x as float, y as float, w as float, h as float, size as integer, strong as boolean, lines = 1 as integer)
    node = label(m.body, text, x, y, w, h, size, m.colors.white, strong, lines)
    node.horizAlign = "center"
end sub

sub onMemoryPressure()
    if not m.top.memoryPressure or m.preload = invalid then return
    m.canvas.RemoveChild(m.preload)
    m.preload.uri = ""
    m.preload = invalid
    m.preloadItem = invalid
end sub

sub preparePhoto()
    if m.top.memoryPressure or (not showSlide("photos") and not m.offlineRotation) then return
    m.forceLocalPhoto = false
    if m.preload <> invalid
        if m.preload.loadStatus = "ready" then return
        if m.preload.loadStatus <> "failed" and m.session.TotalMilliseconds() - m.preloadStarted < 15000 then return
        m.forceLocalPhoto = true
        m.canvas.RemoveChild(m.preload)
    end if
    item = selectUnique(photoPool(), m.photoSeen, "id")
    m.forceLocalPhoto = false
    if item = invalid then return
    url = strOr(item.url)
    if Left(url,5) <> "pkg:/" and Left(url,8) <> "https://"
        if Left(url,1) = "/" then url = Mid(url,2)
        url = "https://norwood.ma/" + url
    end if
    url = CreateObject("roRegex", " ", "").ReplaceAll(url,"%20")
    m.preloadItem = item
    m.preloadStarted = m.session.TotalMilliseconds()
    ' The default is unchanged. Per-photo overrides use the original
    ' aspect ratio and translate the full poster within the screen.
    m.preloadOffset = [0,0]
    framing = m.photoFraming[strOr(item.id)]
    if type(framing) = "roAssociativeArray"
        originalW = settingNumber(framing.width,0,1,10000)
        originalH = settingNumber(framing.height,0,1,10000)
        if originalW > 0 and originalH > 0
            ratio = originalW / originalH
            if ratio >= 0.5 and ratio <= 4
                w = 1920
                h = 1920 / ratio
                if h < 1080
                    h = 1080
                    w = 1080 * ratio
                end if
                x = (1920-w) * settingNumber(framing.x,50,0,100) / 100.0
                y = (1080-h) * settingNumber(framing.y,50,0,100) / 100.0
                m.preloadOffset = [x,y]
                m.preload = picture(m.canvas, "", x,y,w,h,"scaleToFit")
                ' Avoid allocating a larger texture than the source requires.
                loadScale = 1.0
                if w > originalW then loadScale = originalW/w
                m.preload.loadWidth = Int(w*loadScale)
                m.preload.loadHeight = Int(h*loadScale)
            else
                m.preload = picture(m.canvas, "", 0,0,1920,1080, "scaleToZoom")
            end if
        else
            m.preload = picture(m.canvas, "", 0,0,1920,1080, "scaleToZoom")
        end if
    else
        m.preload = picture(m.canvas, "", 0,0,1920,1080, "scaleToZoom")
    end if
    m.preload.opacity = 0
    m.preload.uri = url
end sub

sub renderPhoto(item as dynamic)
    if m.preload = invalid then return
    photo = m.preload
    m.canvas.RemoveChild(photo)
    m.body.AppendChild(photo)
    photo.opacity = 1
    photo.translation = m.preloadOffset
    m.preload = invalid
    ' Full-screen, aspect-preserving photo; credit is a discreet overlay.
    m.photoCredit = CreateObject("roSGNode", "Group")
    m.body.AppendChild(m.photoCredit)
    title = strOr(item.title).Trim()
    showTitle = m.photoTitleEnabled and title <> ""
    showCredit = m.photoCreditEnabled
    creditWidth = 390
    creditX = m.safeWidth-creditWidth
    titleWidth = m.safeWidth-36
    if showCredit and m.photoCreditAlign = "right" then titleWidth = creditX-44
    titleHeight = 68
    creditY = 0
    creditHeight = 68
    creditAlign = "right"
    if m.photoCreditAlign = "below"
        creditX = 18
        creditWidth = m.safeWidth-36
        creditHeight = 34
        creditAlign = "left"
        if showTitle then creditY = titleHeight
    end if
    m.photoCreditHeight = 0
    if showTitle then m.photoCreditHeight = titleHeight
    if showCredit and creditY+creditHeight > m.photoCreditHeight then m.photoCreditHeight = creditY+creditHeight
    if m.photoCreditStyle = "panel"
        if showTitle then block(m.photoCredit,0,0,titleWidth+36,titleHeight,"0x081D32CC")
        if showCredit
            if creditAlign = "right"
                block(m.photoCredit,creditX,creditY,creditWidth,creditHeight,"0x081D32CC")
            else
                block(m.photoCredit,0,creditY,creditWidth+36,creditHeight,"0x081D32CC")
            end if
        end if
    end if
    if showTitle
        if m.photoCreditStyle = "shadow" then label(m.photoCredit,title,20,2,titleWidth,titleHeight,30,"0x000000DD",true,2)
        label(m.photoCredit,title,18,0,titleWidth,titleHeight,30,m.colors.white,true,2)
    end if
    if showCredit
        if m.photoCreditStyle = "shadow"
            shadow = label(m.photoCredit,"Photo: Frank Adams",creditX,creditY+2,creditWidth,creditHeight,25,"0x000000DD",false)
            shadow.horizAlign = creditAlign
        end if
        credit = label(m.photoCredit,"Photo: Frank Adams",creditX,creditY,creditWidth,creditHeight,25,m.colors.white,false)
        credit.horizAlign = creditAlign
    end if
end sub

sub layoutSafe()
    m.body.scale = [1,1]
    m.body.translation = [0,0]
    resizeBrandPicture(m.qr,m.qrSize)
    if m.slide.kind = "alerts"
        ' The alert stage already has overscan-safe text padding. Do not shrink
        ' the yellow background or body a second time.
        resizeBrandPicture(m.qr,90)
        m.qr.translation = [m.safeRight-90,936]
        m.eventQR.translation = [m.safeRight-700,958]
        return
    end if
    if m.slide.kind = "station" then return
    if m.slide.kind = "photo"
        if m.photoCredit <> invalid
            creditY = 1018-m.photoCreditHeight
            if m.alertGroup.visible then creditY = m.alertCrawlY-12-m.photoCreditHeight
            if m.photoCreditPosition = "top" then creditY = 54
            m.photoCredit.translation = [m.safeLeft, creditY]
        end if
        return
    end if
    safeScale = m.safeWidth / 1920
    verticalScale = safeScale
    qrY = 901
    if m.alertGroup.visible
        verticalScale = 0.86
        qrY = 840
    end if
    m.body.scale = [safeScale, verticalScale]
    m.body.translation = [m.safeLeft, 35]
    m.qr.translation = [m.safeRight - m.qrSize, qrY]
    m.eventQR.translation = [m.safeRight - 700, qrY + 39]
end sub

function startBounce(node as object, width as integer, height as integer, bottom as integer, edge as integer, dx as float, dy as float) as object
    x = m.safeLeft - 1 + Rnd(m.safeWidth - width + 1)
    topEdge = 54
    y = topEdge + Rnd(bottom - topEdge - height)
    if Rnd(2) = 1 then dx = -dx
    if Rnd(2) = 1 then dy = -dy
    if edge = 1
        x = m.safeLeft
        dx = Abs(dx)
    else if edge = 2
        x = m.safeRight - width
        dx = -Abs(dx)
    else if edge = 3
        y = topEdge
        dy = Abs(dy)
    else
        y = bottom - height
        dy = -Abs(dy)
    end if
    node.translation = [x, y]
    return {x:x,y:y,w:width,h:height,vx:dx,vy:dy}
end function

function alertDetailPages(items as object) as object
    pages = []
    opts = m.alertLayout
    x = opts.sideInset
    if x < m.safeLeft then x = m.safeLeft
    w = 1920 - 2*x
    for each item in items
        value = strOr(item.expanded,item.summary)
        value = alertAscii(CreateObject("roRegex", Chr(92) + "s+", "").ReplaceAll(value," ").Trim())
        if value = "" then value = "Monitor official updates."
        eyebrowY = 130 + opts.topInset
        eyebrowHeight = Int(opts.eyebrowSize*1.30)+4
        titleY = eyebrowY+eyebrowHeight+opts.gap
        titleFit = fitText(alertAscii(item.title),w-24,150,opts.titleSize,36)
        titleStep = Int(titleFit.size*1.30)+4
        titleHeight = titleFit.lines.Count()*titleStep
        bodyY = titleY+titleHeight+opts.gap
        credit = "Source: " + alertAscii(strOr(item.detail,"Official notification"))
        creditFit = fitText(credit,w-24,90,opts.sourceSize,20,false)
        creditStep = Int(creditFit.size*1.30)+4
        creditHeight = creditFit.lines.Count()*creditStep
        creditY = 910-creditHeight
        bodyLimit = creditY-bodyY-opts.gap-12
        ' Prefer large, readable type over cramming dense notices onto one page.
        ' Keep every line and give each its own full-width, nonwrapping label.
        fitted = fitText(value,w-32,bodyLimit,opts.bodySize,opts.minBodySize,false)
        bodyStep = Int(fitted.size*1.30)+4
        perPage = Int(bodyLimit/bodyStep)
        if perPage < 1 then perPage = 1
        pageCount = Int((fitted.lines.Count()+perPage-1)/perPage)
        for pageIndex = 0 to pageCount-1
            current = []
            for lineIndex = pageIndex*perPage to (pageIndex+1)*perPage-1
                if lineIndex >= fitted.lines.Count() then exit for
                current.Push(fitted.lines[lineIndex])
            end for
            pages.Push({kind:"alerts",seconds:m.slideDurations.alerts,alertKey:m.alertKey,item:item,lines:current,size:fitted.size,bodyStep:bodyStep,titleFit:titleFit,titleStep:titleStep,bodyY:bodyY,creditFit:creditFit,creditStep:creditStep,creditY:creditY,layout:opts,eyebrowY:eyebrowY,eyebrowHeight:eyebrowHeight,titleY:titleY,x:x,w:w,pageNumber:pageIndex+1,pageCount:pageCount})
        end for
    end for
    return pages
end function

sub alertLines(lines as object, x as float, y as float, w as float, stepSize as integer, size as integer, color as string, strong = false as boolean)
    for each line in lines
        textNode = label(m.body,line,x,y,w,stepSize,size,color,strong)
        textNode.vertAlign = "center"
        y += stepSize
    end for
end sub

 ' Layout every announcement before display; a long notice is split rather
' than clipped or shrunk. Titles may also be continued if exceptionally long.
function heyNoticePages(items as object) as object
    pages = []
    batch = []
    used = 0
    budget = 610
    for each item in items
        titleLines = tvWrap(strOr(item.title),1680,43,true)
        detailLines = []
        if strOr(item.detail).Trim() <> "" then detailLines = tvWrap(strOr(item.detail),1680,32,false)
        titleStart = 0
        detailStart = 0
        while titleStart < titleLines.Count() or detailStart < detailLines.Count()
            titlePart = []
            ' Reserve space for details; only very long titles need continuation.
            if titleStart >= titleLines.Count()
                titlePart.Push(titleLines[0])
            else
                for k = titleStart to titleLines.Count()-1
                    if titlePart.Count() >= 8 then exit for
                    titlePart.Push(titleLines[k])
                    titleStart += 1
                end for
            end if
            detailPart = []
            available = Int((budget-titlePart.Count()*60-32)/46)
            if available < 1 then available = 1
            if titleStart >= titleLines.Count()
                while detailStart < detailLines.Count() and detailPart.Count() < available
                    detailPart.Push(detailLines[detailStart])
                    detailStart += 1
                end while
            end if
            rowHeight = titlePart.Count()*60+28
            if detailPart.Count() > 0 then rowHeight += 4+detailPart.Count()*46
            if batch.Count() > 0 and (used+rowHeight > budget or batch.Count() >= m.heyMaxRows)
                pages.Push({kind:"hey",seconds:m.slideDurations.hey,items:batch})
                batch = []
                used = 0
            end if
            batch.Push({titleLines:titlePart,detailLines:detailPart})
            used += rowHeight
            if titleStart < titleLines.Count() or detailStart < detailLines.Count()
                pages.Push({kind:"hey",seconds:m.slideDurations.hey,items:batch})
                batch = []
                used = 0
            end if
        end while
    end for
    if batch.Count() > 0 then pages.Push({kind:"hey",seconds:m.slideDurations.hey,items:batch})
    for i = 0 to pages.Count()-1
        pages[i].pageNumber = i+1
        pages[i].pageCount = pages.Count()
    end for
    return pages
end function

sub renderNotices()
    if m.slide.kind = "alerts"
        if m.slide.item = invalid then return
        ink = "0x151515FF"
        block(m.body,0,130,1920,800,"0xF6D443FF")
        x = m.slide.x
        w = m.slide.w
        opts = m.slide.layout
        pageText = "OFFICIAL ALERT"
        if m.slide.pageCount > 1 then pageText += "  |  " + m.slide.pageNumber.ToStr() + " OF " + m.slide.pageCount.ToStr()
        eyebrow = label(m.body,pageText,x,m.slide.eyebrowY,w,m.slide.eyebrowHeight,opts.eyebrowSize,ink,true)
        alertLines(m.slide.titleFit.lines,x,m.slide.titleY,w,m.slide.titleStep,m.slide.titleFit.size,ink,true)
        alertLines(m.slide.lines,x,m.slide.bodyY,w,m.slide.bodyStep,m.slide.size,ink)
        block(m.body,x,m.slide.creditY-8,w,2,"0x15151555")
        alertLines(m.slide.creditFit.lines,x,m.slide.creditY,w,m.slide.creditStep,m.slide.creditFit.size,ink)
        return
    end if
    label(m.body, "Hey, Norwood!", 64, 175, 1450, 92, 68, m.colors.gold, true)
    if m.slide.pageCount > 1
        pageLabel = label(m.body,m.slide.pageNumber.ToStr()+" / "+m.slide.pageCount.ToStr(),1520,185,280,70,30,m.colors.soft)
        pageLabel.horizAlign = "right"
    end if
    y = 285
    for i = 0 to m.slide.items.Count()-1
        row = m.slide.items[i]
        alertLines(row.titleLines,64,y,1740,60,43,m.colors.white,true)
        y += row.titleLines.Count()*60
        if row.detailLines.Count() > 0
            alertLines(row.detailLines,64,y+4,1740,46,32,m.colors.soft)
            y += 4+row.detailLines.Count()*46
        end if
        y += 15
        if i < m.slide.items.Count()-1
            block(m.body,64,y,1740,2,m.colors.line)
            y += 13
        end if
    end for
end sub

sub renderCustom()
    item = m.slide.item
    if not customActive(item) then return
    template = strOr(item.template,"announcement")
    slideHeading(strOr(item.eyebrow,"NORWOOD.MA"),item.title,64)
    if template = "image"
        url = safeImageUrl(item.image)
        if url <> "" then picture(m.body,url,70,288,1760,585)
    else if template = "list" or template = "statistics"
        data = item.items
        if type(data) = "roArray"
            count = data.Count()
            if count > 8 then count = 8
            if count > 0
                h = Int(585/count)
                for i = 0 to count-1
                    row = data[i]
                    if type(row) <> "roAssociativeArray" then continue for
                    y = 288 + i*h
                    titleFit = fitText(strOr(row.title),1100,h-4,43,25)
                    detailFit = fitText(strOr(row.detail),570,h-4,36,23,false)
                    label(m.body,titleFit.lines.Join(Chr(10)),70,y,1120,h-4,titleFit.size,m.colors.white,true,titleFit.lines.Count())
                    detail = label(m.body,detailFit.lines.Join(Chr(10)),1220,y,570,h-4,detailFit.size,m.colors.gold,false,detailFit.lines.Count())
                    detail.horizAlign = "right"
                    block(m.body,70,y+h-2,1740,2,m.colors.line)
                end for
            end if
        end if
    else
        fitted = fitText(strOr(item.text),1670,580,50,28,false)
        label(m.body,fitted.lines.Join(Chr(10)),70,288,1730,580,fitted.size,m.colors.white,false,fitted.lines.Count())
    end if
    label(m.body,strOr(item.footer),70,882,1500,55,26,m.colors.soft,false,2)
end sub

sub bounceTick()
    if m.bounceBodies = invalid then return
    ' Positions and velocities stay in BrightScript data. Exchange only
    ' the velocity normal to the contact; keep tangential motion.
    nowMs = m.session.TotalMilliseconds()
    frameStep = (nowMs - m.bounceTime) / 50.0
    m.bounceTime = nowMs
    if frameStep < 0 then frameStep = 0
    if frameStep > 2 then frameStep = 2
    for each body in m.bounceBodies
        body.x += body.vx * frameStep
        body.y += body.vy * frameStep
        clampBounce(body)
    end for
    for i = 0 to m.bounceBodies.Count()-2
        for j = i+1 to m.bounceBodies.Count()-1
            a = m.bounceBodies[i]
            b = m.bounceBodies[j]
            key = i.ToStr() + ":" + j.ToStr()
            overlap = a.x < b.x+b.w and a.x+a.w > b.x and a.y < b.y+b.h and a.y+a.h > b.y
            if overlap
                if m.bouncePairs[key] <> true
                    ' Separate the rectangles by the smaller penetration.
                    if a.x+a.w/2 > b.x+b.w/2
                        leftBody = b
                        rightBody = a
                    else
                        leftBody = a
                        rightBody = b
                    end if
                    if a.y+a.h/2 > b.y+b.h/2
                        topBody = b
                        bottomBody = a
                    else
                        topBody = a
                        bottomBody = b
                    end if
                    overlapX = leftBody.x+leftBody.w-rightBody.x
                    overlapY = topBody.y+topBody.h-bottomBody.y
                    if overlapX <= overlapY
                        if leftBody.vx > rightBody.vx
                            temp = leftBody.vx
                            leftBody.vx = rightBody.vx
                            rightBody.vx = temp
                        end if
                        leftBody.x -= overlapX/2 + .1
                        rightBody.x += overlapX/2 + .1
                    else
                        if topBody.vy > bottomBody.vy
                            temp = topBody.vy
                            topBody.vy = bottomBody.vy
                            bottomBody.vy = temp
                        end if
                        topBody.y -= overlapY/2 + .1
                        bottomBody.y += overlapY/2 + .1
                    end if
                    clampBounce(a)
                    clampBounce(b)
                end if
                m.bouncePairs[key] = true
            else
                m.bouncePairs[key] = false
            end if
        end for
    end for
    for i = 0 to m.bounceBodies.Count()-1
        body = m.bounceBodies[i]
        m.bounceNodes[i].translation = [body.x,body.y]
    end for
    if m.bounceClockLabel <> invalid
        if m.bounceClockText <> m.clockValue
            m.bounceClockText = m.clockValue
            m.bounceClockLabel.text = m.clockValue
        end if
    end if
end sub

sub clampBounce(body as object)
    if body.x < m.safeLeft
        body.x = m.safeLeft
        body.vx = Abs(body.vx)
    else if body.x+body.w > m.safeRight
        body.x = m.safeRight-body.w
        body.vx = -Abs(body.vx)
    end if
    if body.y < 54
        body.y = 54
        body.vy = Abs(body.vy)
    else if body.y+body.h > 1026
        body.y = 1026-body.h
        body.vy = -Abs(body.vy)
    end if
end sub

sub renderDinner()
    restaurants = []
    now = eastern(utcNow().AsSeconds())
    day = Left(now.GetWeekday(), 3)
    for each r in rows("restaurants", "restaurants")
        town = LCase(strOr(r.municipality, strOr(r.city, strOr(r.coverage, "Norwood")))).Trim()
        if town <> "norwood" or r.out_of_town = true or r.dinner_spinner = false or r.food_menu = false or strOr(r.name) = ""
            continue for
        end if
        if r.hours <> invalid and restaurantDone(r.hours[day], now.GetHours() * 60 + now.GetMinutes())
            continue for
        end if
        restaurants.Push(r)
    end for
    m.dinner = selectUnique(restaurants, m.restaurantSeen, "name")
    m.wheel = picture(m.body, "pkg:/images/wheel.png", 1104, 252, 600, 600)
    m.wheel.scaleRotateCenter = [300, 300]
    picture(m.body, "pkg:/images/pointer.png", 1368, 210, 72, 78)
    hub = picture(m.body, "", 1336, 484, 136, 136)
    hub.loadWidth = 272
    hub.loadHeight = 272
    hub.uri = "pkg:/images/hub.png"
    m.dinnerStatus = label(m.body, "SPINNING…", 80, 492, 950, 63, 38, m.colors.gold, true)
    m.dinnerName = label(m.body, "", 80, 566, 935, 156, 64, m.colors.white, true, 2)
    m.dinnerDetails = label(m.body, "", 80, 751, 935, 88, 34, m.colors.soft, false, 2)
    m.dinnerNote = label(m.body, "", 80, 875, 935, 52, 26, m.colors.soft)
    m.wheelStop = 6.2831853 * (3 + (Rnd(8) - 1) / 8)
    m.dinnerShown = false
end sub

function restaurantDone(hours as dynamic, minutes as integer) as boolean
    if hours = invalid then return false
    if GetInterface(hours, "ifString") <> invalid
        if hours = "closed" then return true
        hours = [hours]
    end if
    if GetInterface(hours, "ifArray") = invalid then return false
    known = false
    for each span in hours
        parts = strOr(span).Split("-")
        if parts.Count() <> 2 or Instr(1, parts[0], ":") = 0 or Instr(1, parts[1], ":") = 0
            continue for
        end if
        opens = Val(parts[0].Split(":")[0]) * 60 + Val(parts[0].Split(":")[1])
        closes = Val(parts[1].Split(":")[0]) * 60 + Val(parts[1].Split(":")[1])
        known = true
        if closes <= opens or minutes < closes then return false
    end for
    return known
end function

sub animateDinner(age as double)
    fraction = age / 3.8
    if fraction > 1 then fraction = 1
    m.wheel.rotation = m.wheelStop * (1 - (1 - fraction) ^ 3)
    if fraction >= 1 and not m.dinnerShown
        m.dinnerShown = true
        if m.dinner = invalid
            m.dinnerStatus.text = "DINNER SPINNER"
            m.dinnerName.text = "Check today’s options at Norwood.ma"
        else
            m.dinnerStatus.text = "TODAY’S PICK"
            m.dinnerName.text = m.dinner.name
            m.dinnerDetails.text = strOr(m.dinner.cuisine) + "  •  " + strOr(m.dinner.address)
            m.dinnerNote.text = "A random Norwood pick. Chosen by fate. No paid placement."
        end if
    end if
end sub

sub renderTransit()
    left = 82
    label(m.body, "LIVE TRAFFIC & TRANSIT", left, 135, 1710, 55, 32, m.colors.gold, true)
    map = CreateObject("roSGNode", "Group")
    map.translation = [left,196]
    map.clippingRect = [0,0,1060,640]
    m.body.AppendChild(map)
    picture(map, "pkg:/images/map.jpg", 0, 0, 1060, 640, "scaleToFill")
    frame = ParseJson(ReadAsciiFile("pkg:/data/map-frame.json"))
    m.mapFrame = frame
    scaleX = 1060 / frame.width
    scaleY = 640 / frame.height
    tileStamp = Int(utcNow().AsSeconds() / 300).ToStr()
    m.trafficTiles = []
    for tileY = Int(frame.top / 256) to Int((frame.top + frame.height - 1) / 256)
        for tileX = Int(frame.left / 256) to Int((frame.left + frame.width - 1) / 256)
            url = "https://norwood-tomtom.frankpadams.workers.dev/traffic/13/" + tileX.ToStr()+"/"+tileY.ToStr()+".png?v="+tileStamp
            tile = picture(map, url, (tileX*256-frame.left)*scaleX, (tileY*256-frame.top)*scaleY, 256*scaleX, 256*scaleY, "scaleToFill")
            m.trafficTiles.Push(tile)
        end for
    end for
    picture(map, "pkg:/images/transit-routes.png", 0, 0, 1060, 640, "scaleToFill")
    m.markers = CreateObject("roSGNode", "Group")
    map.AppendChild(m.markers)
    m.transitBoard = CreateObject("roSGNode", "Group")
    m.body.AppendChild(m.transitBoard)
    label(m.body, "34E bus / dashed route · arrow", left, 839, 470, 42, 26, "0xFF7EC5FF", true)
    label(m.body, "Rail line / train · arrow · station", left + 487, 839, 600, 42, 26, "0xE3C4FFFF", true)
    m.serviceLabel = label(m.body, "", left, 884, 1791, 84, 24, m.colors.soft, false, 3)
    renderTransitBoard()
end sub

function mapPoint(lat as double, lon as double) as object
    rad = lat * 0.0174532925199433#
    sinLat = Sin(rad)
    tx = (lon + 180#) / 360# * 2097152# - m.mapFrame.left
    ty = (0.5# - Log((1 + sinLat)/(1 - sinLat)) / 12.5663706143592#) * 2097152# - m.mapFrame.top
    return [tx * 1060 / m.mapFrame.width, ty * 640 / m.mapFrame.height]
end function

sub renderTransitBoard()
    m.transitDirty = false
    clear(m.transitBoard)
    clear(m.markers)
    now = utcNow().AsSeconds()
    names = ["Norwood Depot","Norwood Central","Windsor Gardens"]
    locations = [[42.196857,-71.196688],[42.188767,-71.199891],[42.172127,-71.22071]]
    for i = 0 to 2
        x = 1152
        y = 203 + i * 206
        point = mapPoint(locations[i][0], locations[i][1])
        picture(m.markers, "pkg:/images/stop.png", point[0]-11, point[1]-11, 22,22)
        block(m.markers, point[0]+10, point[1]-15, 182, 30, "0x081D32DD")
        label(m.markers, names[i], point[0]+15, point[1]-15, 170, 30, 20, m.colors.white, true)
        label(m.transitBoard, names[i], x, y, 718, 48, 38, m.colors.gold, true)
        prediction = "prediction"+i.ToStr()
        schedule = "schedule"+i.ToStr()
        tomorrow = "tomorrow"+i.ToStr()
        hasSchedule = recent(schedule, 1800) or recent(tomorrow, 1800)
        for row = 0 to 1
            direction = 1 - row
            text = m.transitLabels.inbound
            tripKey = schedule
            live = departure(prediction, direction, now, 150)
            planned = departure(schedule, direction, now, 1800)
            if planned = 0
                tripKey = tomorrow
                planned = departure(tomorrow, direction, now, 1800)
            end if
            if planned = 0 and not hasSchedule
                tripKey = ""
                planned = bundledDeparture(i, direction, now)
            end if
            if direction = 0
                text = m.transitLabels.outboundUnknown
                if live > 0
                    head = departureHeadsign(prediction,live,direction)
                else
                    head = departureHeadsign(tripKey,planned,direction)
                end if
                if head <> "" then text = CreateObject("roRegex", Chr(92) + "{destination" + Chr(92) + "}", "").ReplaceAll(m.transitLabels.outbound, head)
            end if
            timeText = "No departure data"
            if live > 0
                minutes = Int((live-now+59)/60)
                if minutes <= 0
                    timeText = "Due"
                else
                    timeText = minutes.ToStr() + " min"
                end if
                timeText += "  ·  " + clockText(eastern(live))
            else if planned > 0
                timeText = "Sched. " + clockText(eastern(planned))
                if Left(eastern(planned).ToISOString(), 10) > Left(eastern(now).ToISOString(), 10)
                    timeText = "Tomorrow " + clockText(eastern(planned))
                end if
            else if not hasSchedule
                timeText = "Unavailable"
                if m.session.TotalMilliseconds() < m.transitWarmup * 1000 then timeText = "Loading…"
            else
                timeText = "No upcoming train"
            end if
            lineY = y + 53 + row * 54
            fitted = fitText(text,432,48,27,19,true)
            label(m.transitBoard, fitted.lines.Join(Chr(10)), x, lineY, 432, 48, fitted.size, m.colors.white, true, fitted.lines.Count())
            value = label(m.transitBoard, timeText, 1592, lineY, 275, 48, 27, m.colors.soft)
            value.horizAlign = "right"
        end for
        block(m.transitBoard, x, y + 175, 717, 2, m.colors.line)
    end for
    if recent("vehicles", 120) and m.snapshot.vehicles.data <> invalid
        for each item in m.snapshot.vehicles.data
            p = item.attributes
            if p = invalid then continue for
            lat = numberOrInvalid(p.latitude)
            lon = numberOrInvalid(p.longitude)
            if lat = invalid or lon = invalid then continue for
            if lat < -85 or lat > 85 or lon < -180 or lon > 180 then continue for
            if now - epoch(strOr(p.updated_at)) > 180
                continue for
            end if
            point = mapPoint(lat, lon)
            if point[0] < 18 or point[0] > 1042 or point[1] < 18 or point[1] > 622
                continue for
            end if
            isBus = false
            if item.relationships <> invalid and item.relationships.route <> invalid and item.relationships.route.data <> invalid
                isBus = item.relationships.route.data.id = "34E"
            end if
            badge = "train"
            text = "Train"
            if isBus
                badge = "bus"
                text = "34E"
            end if
            bearing = numberOrInvalid(p.bearing)
            if bearing <> invalid
                arrow = picture(m.markers, "pkg:/images/"+badge+"-arrow.png", point[0]-25, point[1]-25, 50,50)
                arrow.scaleRotateCenter = [25,25]
                arrow.rotation = -bearing * 0.0174532925199433
            end if
            picture(m.markers, "pkg:/images/"+badge+".png", point[0]-16, point[1]-16, 32,32)
            node = label(m.markers, text, point[0]-24, point[1]-14, 48,28, 13, m.colors.white, true)
            node.horizAlign = "center"
        end for
    end if
    trafficAvailable = false
    for each tile in m.trafficTiles
        if tile.loadStatus = "ready" then trafficAvailable = true
    end for
    trafficText = "Traffic tiles unavailable"
    if trafficAvailable then trafficText = "Traffic © TomTom"
    status = "MBTA data unavailable"
    if recent("vehicles", 120) then status = "MBTA updated " + clockText(eastern(m.updated.vehicles))
    if recent("service", 120) and m.snapshot.service.data <> invalid
        for each item in m.snapshot.service.data
            if item.attributes = invalid
                continue for
            end if
            notice = strOr(item.attributes.short_header, strOr(item.attributes.header))
            if notice <> "" then status += "  •  " + notice
        end for
    end if
    m.serviceLabel.text = trafficText + "  •  Basemap: Esri, HERE, Garmin, USGS  •  " + status
end sub

' Match the destination to the specific departure we show, not another train.
function departureHeadsign(key as string, stamp as double, direction as integer) as string
    if key = "" or stamp = 0 then return ""
    feed = m.snapshot[key]
    if feed = invalid then return ""
    if feed.data = invalid or feed.included = invalid then return ""
    for each item in feed.data
        p = item.attributes
        if p = invalid then continue for
        if numberOrInvalid(p.direction_id) <> direction or p.schedule_relationship = "CANCELLED" then continue for
        if epoch(strOr(p.departure_time,strOr(p.arrival_time))) <> stamp then continue for
        if item.relationships = invalid then continue for
        if item.relationships.trip = invalid then continue for
        if item.relationships.trip.data = invalid then continue for
        tripId = strOr(item.relationships.trip.data.id)
        if tripId = "" then continue for
        for each trip in feed.included
            if trip.type <> "trip" or trip.id <> tripId or trip.attributes = invalid then continue for
            return strOr(trip.attributes.headsign)
        end for
        return ""
    end for
    return ""
end function

function departure(key as string, direction as integer, now as double, maxAge as integer) as double
    if not recent(key, maxAge) or m.snapshot[key].data = invalid then return 0#
    best = 0#
    for each item in m.snapshot[key].data
        p = item.attributes
        if p = invalid then continue for
        directionId = numberOrInvalid(p.direction_id)
        if directionId = invalid then continue for
        if directionId <> direction or p.schedule_relationship = "CANCELLED" then continue for
        stamp = epoch(strOr(p.departure_time, strOr(p.arrival_time)))
        if stamp >= now - 60 and (best = 0 or stamp < best) then best = stamp
    end for
    return best
end function

function bundledDeparture(station as integer, direction as integer, now as double) as double
    if m.bundledSchedules = invalid then return 0#
    for each slot in m.bundledSchedules[station]
        if slot[0] >= now - 60 and slot[1] = direction and slot[0] < now + 172800 then return slot[0] + 0#
    end for
    return 0#
end function
