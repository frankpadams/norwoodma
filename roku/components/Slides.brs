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

sub clear(parent as object)
    count = parent.GetChildCount()
    if count > 0 then parent.RemoveChildrenIndex(count, 0)
end sub

sub drawSlide()
    clear(m.body)
    kind = m.slide.kind
    m.photoCredit = invalid
    if kind <> "station"
        m.bounceObjects = invalid
        m.bounceClockLabel = invalid
    end if
    m.header.visible = kind <> "station" and kind <> "photo"
    m.qr.visible = m.header.visible
    m.eventQR.visible = kind = "events"
    m.progress.visible = m.header.visible
    if kind = "photo" or kind = "alerts"
        m.template.uri = ""
    else
        index = m.backgroundIndex
        if kind = "trivia" and m.slide.reveal
            index = (index + 6) mod 7
        else
            m.backgroundIndex = (index + 1) mod 7
        end if
        m.template.uri = "pkg:/images/background-" + index.ToStr() + ".jpg"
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
        slideHeading("FIVE-DAY FORECAST • 02062", "Norwood Weather", 77)
        renderWeather()
    else if kind = "dinner"
        slideHeading("DINNER SPINNER", "", 80)
        label(m.body, "Can’t decide what to eat?", 80, 222, 940, 210, 78, m.colors.white, true, 2)
        renderDinner()
    else if kind = "photo"
        renderPhoto(m.slide.item)
    else if kind = "transit"
        renderTransit()
    else if kind = "station"
        logo = picture(m.body, "pkg:/images/logo.png", 200, 200, 374, 106)
        qr = picture(m.body, "pkg:/images/qr.png", 1300, 700, m.stationQrSize, m.stationQrSize)
        bottom = 1026
        if m.alertGroup.visible then bottom = 934

        edge = Rnd(4)
        pace = m.stationMotionPercent / 100.0
        m.bounceObjects = [
            {node:logo, w:374, h:106, v:startBounce(logo,374,106,bottom,edge,5*pace,3*pace)}
            {node:qr, w:m.stationQrSize, h:m.stationQrSize, v:startBounce(qr,m.stationQrSize,m.stationQrSize,bottom,(edge+1) mod 4+1,3*pace,2*pace)}
        ]
        m.bounceClockLabel = invalid
        if m.stationClockEnabled
            clockPlate = CreateObject("roSGNode", "Group")
            m.body.AppendChild(clockPlate)
            block(clockPlate, 0, 0, 368, 112, "0x081D32EE")
            m.bounceClockLabel = label(clockPlate, clockText(eastern(utcNow().AsSeconds())), 0, 0, 368, 112, 74, m.colors.gold, true)
            m.bounceClockLabel.horizAlign = "center"
            m.bounceObjects.Push({node:clockPlate,w:368,h:112,v:startBounce(clockPlate,368,112,bottom,edge mod 4+1,4*pace,3.5*pace)})
        end if
    end if
    layoutSafe()
end sub

sub slideHeading(eyebrow as string, title as string, x as integer)
    label(m.body, eyebrow, x, 135, 1720 - x, 50, 33, m.colors.gold, true)
    if title <> "" then label(m.body, title, x, 187, 1720 - x, 92, 68, m.colors.white, true)
end sub

function tvTextWidth(value as string, size as integer, strong = true as boolean) as float
    if m.textMeasure = invalid
        m.measureParent = CreateObject("roSGNode", "Group")
        m.textMeasure = label(m.measureParent, "", 0, 0, 0, 0, size, m.colors.white, strong)
    end if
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
    m.textMeasure.font = font
    m.textMeasure.text = value
    measured = m.textMeasure.boundingRect().width
    if measured > 0 then return measured
    return Len(value) * size * 0.57
end function

function tvWrap(value as string, width as float, size as integer, strong = true as boolean) as object
    clean = CreateObject("roRegex", "\\s+", "").ReplaceAll(value, " ").Trim()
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
    fitted = fitText(q.q,1760,214,83,22)
    label(m.body, fitted.lines.Join(Chr(10)), 77, 210, 1760, 214, fitted.size, m.colors.white, true, fitted.lines.Count())
    for i = 0 to 3
        x = 77 + (i mod 2) * 895
        y = 451 + Int(i / 2) * 177
        ink = m.colors.white
        fill = "0xFFFFFF18"
        if m.slide.reveal and i = q.c
            ink = m.colors.navy
            fill = m.colors.gold
        end if
        block(m.body, x, y, 868, 151, fill)
        answer = Mid("ABCD", i + 1, 1) + ". " + q.a[i]
        fitted = fitText(answer,809,133,54,20,false)
        label(m.body, fitted.lines.Join(Chr(10)), x + 29, y + 8, 809, 133, fitted.size, ink, false, fitted.lines.Count())
    end for
    note = "Answer revealed shortly."
    if m.slide.reveal then note = strOr(q.fact, q.a[q.c]) + "  •  Play more at www.Norwood.ma"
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
    if p <> invalid and p.temperature <> invalid and p.temperature.value <> invalid and now - epoch(strOr(p.timestamp)) < 7200
        temperature = nearestInt(p.temperature.value * 9 / 5 + 32).ToStr() + "°F"
        conditions = strOr(p.textDescription, "Norwood")
    else if recent("backup", 900) and m.snapshot.backup.current <> invalid
        current = m.snapshot.backup.current
        if current.temperature_2m <> invalid and current.weather_code <> invalid
            temperature = nearestInt(current.temperature_2m).ToStr() + "°F"
            conditions = describeWeather(current.weather_code)
        end if
    end if
    if temperature <> ""
        picture(m.weatherHeader, "pkg:/images/" + weatherIcon(conditions) + ".png", 652, 40, 73, 73)
        label(m.weatherHeader, temperature, 743, 36, 175, 81, 58, m.colors.gold, true)
        label(m.weatherHeader, conditions, 915, 41, 469, 71, 34, m.colors.white, false, 2)
    else
        node = label(m.weatherHeader, "Norwood weather unavailable", 620, 41, 680, 71, 30, m.colors.soft)
        node.horizAlign = "center"
    end if
end sub

function weatherIcon(description as string) as string
    text = LCase(description)
    if Instr(1,text,"snow") > 0 or Instr(1,text,"sleet") > 0 then return "snow"
    if Instr(1,text,"rain") > 0 or Instr(1,text,"thunder") > 0 or Instr(1,text,"shower") > 0 then return "rain"
    if Instr(1,text,"cloud") > 0 or Instr(1,text,"fog") > 0 or Instr(1,text,"overcast") > 0 then return "cloud"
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

sub renderWeather()
    periods = []
    nws = false
    if recent("forecast", 1800) and m.snapshot.forecast.properties <> invalid
        values = m.snapshot.forecast.properties.periods
        if values <> invalid
            now = utcNow().AsSeconds()
            for i = 0 to values.Count() - 1
                p = values[i]
                if p.isDaytime <> true or epoch(strOr(p.endTime)) <= now or p.temperature = invalid
                    continue for
                end if
                low = ""
                if i + 1 < values.Count() and values[i+1].isDaytime = false and values[i+1].temperature <> invalid
                    low = "Low " + values[i+1].temperature.ToStr() + "°"
                end if
                periods.Push({day:strOr(p.name), temp:p.temperature.ToStr() + "°", low:low, condition:strOr(p.shortForecast)})
                if periods.Count() = 5 then exit for
            end for
            nws = periods.Count() > 0
        end if
    end if
    if not nws and recent("backup", 1800) and m.snapshot.backup.daily <> invalid
        data = m.snapshot.backup.daily
        if data.time <> invalid and data.weather_code <> invalid and data.temperature_2m_max <> invalid and data.temperature_2m_min <> invalid
            for i = 0 to data.time.Count() - 1
                if data.temperature_2m_max[i] = invalid or data.temperature_2m_min[i] = invalid or data.weather_code[i] = invalid
                    continue for
                end if
                periods.Push({day:dateText(localEpoch(data.time[i], "12:00")), temp:nearestInt(data.temperature_2m_max[i]).ToStr()+"°", low:"Low "+nearestInt(data.temperature_2m_min[i]).ToStr()+"°", condition:describeWeather(data.weather_code[i])})
            end for
        end if
    end if
    for i = 0 to periods.Count() - 1
        card = periods[i]
        x = 77 + i * 356
        block(m.body, x, 328, 337, 423, "0x0A2744BB")
        centerLabel(card.day, x, 361, 337, 60, 43, true)
        picture(m.body, "pkg:/images/" + weatherIcon(card.condition) + ".png", x+112, 429, 113, 102)
        centerLabel(card.temp, x, 529, 337, 96, 80, true)
        centerLabel(card.condition, x, 628, 337, 58, 28, false, 2)
        centerLabel(card.low, x, 685, 337, 45, 32, false)
    end for
    source = "Forecast: Open-Meteo"
    if nws then source = "Forecast: National Weather Service"
    if periods.Count() = 0 then source = "Forecast temporarily unavailable"
    label(m.body, source, 77, 761, 1750, 44, 25, m.colors.soft)
    block(m.body, 77, 822, 1760, 126, "0x0A2744BB")
    label(m.body, "NEPONSET RIVER  ·  PLEASANT STREET", 102, 833, 1580, 44, 30, m.colors.gold, true)
    details = []
    if recent("river", 1800) and m.snapshot.river.features <> invalid
        for each feature in m.snapshot.river.features
            p = feature.properties
            if p = invalid or p.value = invalid or utcNow().AsSeconds() - epoch(strOr(p.time)) > 7200
                continue for
            end if
            if p.parameter_code = "00065" then details.Push(strOr(p.value, FormatJson(p.value)) + " ft")
            if p.parameter_code = "00060" then details.Push(strOr(p.value, FormatJson(p.value)) + " cfs")
        end for
    end if
    reading = "Gauge data temporarily unavailable"
    if details.Count() > 0 then reading = details.Join("  •  ") + "  ·  USGS provisional data  ·  Action stage 8 ft"
    label(m.body, reading, 102, 883, 1150, 47, 31, m.colors.soft)
    if recent("history", 1800) then renderRiverChart(rows("history"))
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
    span = high - low
    if span < 0.01 then span = 0.01
    label(m.body, "7-DAY RIVER HEIGHT", 1332, 827, 475, 33, 23, m.colors.soft, true)
    lastX = 1332
    lastY = 928 - (samples[0].height - low) / span * 61
    for i = 1 to samples.Count() - 1
        x = 1332 + (epoch(samples[i].time) - start) / duration * 470
        y = 928 - (samples[i].height - low) / span * 61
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
    if m.top.memoryPressure then return
    if m.preload <> invalid
        if m.preload.loadStatus = "ready" then return
        if m.preload.loadStatus <> "failed" and m.session.TotalMilliseconds() - m.preloadStarted < 15000 then return
        m.canvas.RemoveChild(m.preload)
    end if
    item = selectUnique(photoPool(), m.photoSeen, "id")
    if item = invalid then return
    url = strOr(item.url)
    if Left(url,5) <> "pkg:/" and Left(url,8) <> "https://"
        if Left(url,1) = "/" then url = Mid(url,2)
        url = "https://norwood.ma/" + url
    end if
    url = CreateObject("roRegex", " ", "").ReplaceAll(url,"%20")
    m.preloadItem = item
    m.preloadStarted = m.session.TotalMilliseconds()
    m.preload = picture(m.canvas, "", 0,0,1920,1080, "scaleToZoom")
    m.preload.opacity = 0
    m.preload.uri = url
end sub

sub renderPhoto(item as dynamic)
    if m.preload = invalid then return
    photo = m.preload
    m.canvas.RemoveChild(photo)
    m.body.AppendChild(photo)
    photo.opacity = 1
    photo.translation = [0, 0]
    m.preload = invalid
    ' Full-screen, aspect-preserving photo; credit is a discreet overlay.
    m.photoCredit = CreateObject("roSGNode", "Group")
    m.body.AppendChild(m.photoCredit)
    block(m.photoCredit, 0, 0, 1250, 68, "0x081D32CC")
    label(m.photoCredit, strOr(item.title), 18, 0, 920, 68, 30, m.colors.white, true, 2)
    credit = label(m.photoCredit, "Photo: Frank Adams", 950, 0, 282, 68, 25, m.colors.soft, false)
    credit.horizAlign = "right"
end sub

sub layoutSafe()
    m.body.scale = [1,1]
    m.body.translation = [0,0]
    if m.slide.kind = "station" then return
    if m.slide.kind = "photo"
        if m.photoCredit <> invalid
            creditY = 950
            if m.alertGroup.visible then creditY = 844
            m.photoCredit.translation = [m.safeLeft, creditY]
        end if
        return
    end if
    safeScale = m.safeWidth / 1920
    verticalScale = safeScale
    qrY = 901
    if m.alertGroup.visible
        verticalScale = 0.83
        qrY = 814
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
    return [dx, dy]
end function

function wrapAlertText(value as string, limit as integer) as object
    clean = CreateObject("roRegex", "\s+", "").ReplaceAll(value, " ").Trim()
    lines = []
    line = ""
    for each word in clean.Tokenize(" ")
        if line <> "" and Len(line) + Len(word) + 1 > limit
            lines.Push(line)
            line = ""
        end if
        while Len(word) > limit
            lines.Push(Left(word,limit))
            word = Mid(word,limit+1)
        end while
        if line <> "" then line += " "
        line += word
    end for
    if line <> "" then lines.Push(line)
    if lines.Count() = 0 then lines.Push("")
    return lines
end function

function alertDetailPages(items as object) as object
    pages = []
    for each item in items
        value = strOr(item.expanded,item.summary)
        if value = "" then value = item.title
        ' Use a conservative fixed line length for long official bulletins.
        ' No repeated SceneGraph text measurement on the animation thread.
        fitted = {size:32,lines:wrapAlertText(value,50)}
        perPage = Int(520/(fitted.size*1.24))
        current = []
        for each line in fitted.lines
            if current.Count() >= perPage
                pages.Push({kind:"alerts",seconds:25,alertKey:m.alertText,item:item,lines:current,size:fitted.size})
                current = []
            end if
            current.Push(line)
        end for
        if current.Count() > 0 then pages.Push({kind:"alerts",seconds:25,alertKey:m.alertText,item:item,lines:current,size:fitted.size})
    end for
    return pages
end function

sub renderNotices()
    if m.slide.kind = "alerts"
        item = m.slide.item
        if item = invalid then return
        ink = "0x151515FF"
        block(m.body, 38, 138, 1844, 860, "0xF6D443FF")
        label(m.body,"OFFICIAL ALERT",64,150,1740,56,32,ink,true)
        titleFit = fitText(item.title,1740,120,58,26)
        label(m.body,titleFit.lines.Join(Chr(10)),64,210,1740,120,titleFit.size,ink,true,titleFit.lines.Count())
        label(m.body,m.slide.lines.Join(Chr(10)),64,340,1740,520,m.slide.size,ink,false,m.slide.lines.Count())
        label(m.body,item.detail,64,885,1740,75,29,ink,true,2)
        return
    end if
    label(m.body, "Hey, Norwood!", 64, 175, 1720, 92, 68, m.colors.gold, true)
    items = m.slide.items
    if items.Count() = 0 then return
    for i = 0 to items.Count() - 1
        y = 295 + i * 150
        label(m.body, items[i].title, 64, y, 1740, 88, 40, m.colors.white, true, 2)
        label(m.body, items[i].detail, 64, y + 88, 1740, 42, 29, m.colors.soft)
        block(m.body, 64, y + 138, 1740, 2, m.colors.line)
    end for
end sub

sub bounceTick()
    if m.bounceObjects = invalid then return
    bottom = 1026
    if m.alertGroup.visible then bottom = 934

    if m.bounceClockLabel <> invalid and m.bounceClockLabel.text <> m.clock.text
        m.bounceClockLabel.text = m.clock.text
    end if
    for each item in m.bounceObjects
        moveBounce(item.node,item.v,item.w,item.h,bottom)
    end for
    for passIndex = 0 to 1
        for first = 0 to m.bounceObjects.Count()-2
            for second = first+1 to m.bounceObjects.Count()-1
                bounceApart(m.bounceObjects[first],m.bounceObjects[second],bottom)
            end for
        end for
    end for
end sub

sub bounceApart(a as object, b as object, bottom as integer)
    p = a.node.translation
    q = b.node.translation
    if p[0] >= q[0]+b.w or p[0]+a.w <= q[0] or p[1] >= q[1]+b.h or p[1]+a.h <= q[1] then return
    leftObject = a
    rightObject = b
    if p[0]+a.w/2 > q[0]+b.w/2
        leftObject = b
        rightObject = a
    end if
    topObject = a
    bottomObject = b
    if p[1]+a.h/2 > q[1]+b.h/2
        topObject = b
        bottomObject = a
    end if
    lp = leftObject.node.translation
    rp = rightObject.node.translation
    tp = topObject.node.translation
    bp = bottomObject.node.translation
    if lp[0]+leftObject.w-rp[0] <= tp[1]+topObject.h-bp[1]
        midPoint = (lp[0]+leftObject.w+rp[0])/2
        if midPoint < m.safeLeft+leftObject.w then midPoint = m.safeLeft+leftObject.w
        if midPoint > m.safeRight-rightObject.w then midPoint = m.safeRight-rightObject.w
        leftObject.node.translation = [midPoint-leftObject.w,lp[1]]
        rightObject.node.translation = [midPoint,rp[1]]
        if leftObject.v[0] > rightObject.v[0]
            leftObject.v[0] = -Abs(leftObject.v[0])
            rightObject.v[0] = Abs(rightObject.v[0])
        end if
    else
        midPoint = (tp[1]+topObject.h+bp[1])/2
        topEdge = 54
        if midPoint < topEdge+topObject.h then midPoint = topEdge+topObject.h
        if midPoint > bottom-bottomObject.h then midPoint = bottom-bottomObject.h
        topObject.node.translation = [tp[0],midPoint-topObject.h]
        bottomObject.node.translation = [bp[0],midPoint]
        if topObject.v[1] > bottomObject.v[1]
            topObject.v[1] = -Abs(topObject.v[1])
            bottomObject.v[1] = Abs(bottomObject.v[1])
        end if
    end if
end sub

sub moveBounce(n as object,v as object,w as integer,h as integer,bottom as integer)
    positionXY = n.translation
    x = positionXY[0]+v[0]
    y = positionXY[1]+v[1]
    if x < m.safeLeft or x+w > m.safeRight
        v[0] = -v[0]
        x = positionXY[0]+v[0]
    end if
    topEdge = 54
    ' Clamp to the current bounds, including when the bottom alert appears.
    if y < topEdge
        v[1] = Abs(v[1])
        y = topEdge
    else if y+h > bottom
        v[1] = -Abs(v[1])
        y = bottom-h
    end if
    if x < m.safeLeft then x = m.safeLeft
    if x+w > m.safeRight then x = m.safeRight-w
    if y < topEdge then y = topEdge
    if y+h > bottom then y = bottom-h
    n.translation = [x,y]
end sub

sub renderDinner()
    restaurants = []
    now = eastern(utcNow().AsSeconds())
    day = Left(now.GetWeekday(), 3)
    for each r in rows("restaurants", "restaurants")
        town = LCase(strOr(r.municipality, strOr(r.city, strOr(r.coverage, "Norwood")))).Trim()
        if town <> "norwood" or r.dinner_spinner = false or r.food_menu = false or strOr(r.name) = ""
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
            text = "Inbound"
            if direction = 0 then text = "Outbound"
            live = departure(prediction, direction, now, 150)
            planned = departure(schedule, direction, now, 1800)
            if planned = 0 then planned = departure(tomorrow, direction, now, 1800)
            if planned = 0 and not hasSchedule then planned = bundledDeparture(i, direction, now)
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
            label(m.transitBoard, text, x, lineY, 452, 48, 27, m.colors.white, true)
            value = label(m.transitBoard, timeText, 1592, lineY, 275, 48, 27, m.colors.soft)
            value.horizAlign = "right"
        end for
        block(m.transitBoard, x, y + 175, 717, 2, m.colors.line)
    end for
    if recent("vehicles", 120) and m.snapshot.vehicles.data <> invalid
        for each item in m.snapshot.vehicles.data
            p = item.attributes
            if p = invalid or p.latitude = invalid or p.longitude = invalid
                continue for
            end if
            if now - epoch(strOr(p.updated_at)) > 180
                continue for
            end if
            point = mapPoint(p.latitude, p.longitude)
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
            if p.bearing <> invalid
                arrow = picture(m.markers, "pkg:/images/"+badge+"-arrow.png", point[0]-25, point[1]-25, 50,50)
                arrow.scaleRotateCenter = [25,25]
                arrow.rotation = -p.bearing * 0.0174532925199433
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

function departure(key as string, direction as integer, now as double, maxAge as integer) as double
    if not recent(key, maxAge) or m.snapshot[key].data = invalid then return 0#
    best = 0#
    for each item in m.snapshot[key].data
        p = item.attributes
        if p = invalid or p.direction_id <> direction or p.schedule_relationship = "CANCELLED"
            continue for
        end if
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
