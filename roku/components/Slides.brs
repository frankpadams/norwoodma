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
    m.template.uri = "pkg:/images/" + kind + ".jpg"
    shifts = [[0,0], [4,3], [0,3], [4,0]]
    m.canvas.translation = shifts[(Int(m.session.TotalMilliseconds() / 60000)) mod shifts.Count()]
    if kind = "news" or kind = "giving"
        renderBoard(m.slide.items, kind)
    else if kind = "events"
        renderEvents(m.slide.items)
    else if kind = "trivia"
        renderTrivia()
    else if kind = "weather"
        renderWeather()
    else if kind = "dinner"
        renderDinner()
    else if kind = "photo"
        renderPhoto(m.slide.item)
    else if kind = "transit"
        renderTransit()
    end if
end sub

sub renderBoard(items as object, kind as string)
    maxHeight = 666
    if kind = "giving" then maxHeight = 604
    height = maxHeight / Int((items.Count() + 1) / 2)
    for i = 0 to items.Count() - 1
        x = 47 + (i mod 2) * 942
        width = 884
        if items.Count() = 1 then width = 1826
        y = 302 + Int(i / 2) * height
        item = items[i]
        size = 47
        if Len(item.title) > 70 then size = 40
        if Len(item.title) > 112 then size = 35
        label(m.body, item.title, x, y + 8, width, height - 56, size, m.colors.white, true, 2)
        label(m.body, item.detail, x, y + height - 50, width, 39, 29, m.colors.soft)
        block(m.body, x, y + height - 4, width, 2, m.colors.line)
    end for
    if kind = "giving"
        label(m.body, "Find details and ways to give in Fundraising & Giving", 47, 917, 1826, 52, 37, m.colors.gold, true)
    end if
end sub

sub renderEvents(items as object)
    lastDate = ""
    y = 308
    x = 47
    for i = 0 to items.Count() - 1
        if i = 6
            lastDate = ""
            x = 985
            y = 308
        end if
        item = items[i]
        if lastDate <> item.day
            label(m.body, item.date, x, y, 885, 31, 28, m.colors.gold, true)
            y += 34
            lastDate = item.day
        end if
        fontSize = 34
        if Len(item.title) > 58 then fontSize = 28
        label(m.body, item.title, x, y, 885, 40, fontSize, m.colors.white, true)
        label(m.body, item.detail, x, y + 37, 885, 31, 25, m.colors.soft)
        y += 73
    end for
end sub

sub renderTrivia()
    q = m.question
    if q = invalid or q.a = invalid or q.a.Count() <> 4 then return
    fontSize = 83
    if Len(q.q) > 82 then fontSize = 69
    if Len(q.q) > 144 then fontSize = 56
    label(m.body, q.q, 77, 210, 1760, 214, fontSize, m.colors.white, true, 3)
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
        size = 54
        if Len(answer) > 47 then size = 42
        label(m.body, answer, x + 29, y + 8, 809, 133, size, ink, false, 3)
    end for
    note = "Answer revealed shortly."
    if m.slide.reveal then note = strOr(q.fact, q.a[q.c]) + "  •  Play more at www.Norwood.ma"
    label(m.body, note, 77, 793, 1760, 154, 42, m.colors.soft, false, 3)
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
        picture(m.weatherHeader, "pkg:/images/" + weatherIcon(conditions) + ".png", 652, 27, 73, 73)
        label(m.weatherHeader, temperature, 743, 21, 175, 81, 58, m.colors.gold, true)
        label(m.weatherHeader, conditions, 915, 28, 469, 71, 34, m.colors.white, false, 2)
    else
        node = label(m.weatherHeader, "Norwood weather unavailable", 620, 28, 680, 71, 30, m.colors.soft)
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

sub renderPhoto(item as dynamic)
    if item = invalid then item = {url:"pkg:/images/fallback-photo.jpg",title:"Rainbow over downtown Norwood"}
    url = strOr(item.url)
    if Left(url, 5) <> "pkg:/" and Left(url, 8) <> "https://"
        if Left(url, 1) = "/" then url = Mid(url, 2)
        url = "https://norwood.ma/" + url
    end if
    url = CreateObject("roRegex", " ", "").ReplaceAll(url, "%20")
    m.photo = picture(m.body, "pkg:/images/fallback-photo.jpg", 0, 130, 1920, 808)
    m.photoTitle = label(m.body, "Rainbow over downtown Norwood", 47, 939, 1300, 38, 27, m.colors.white, true)
    m.photoCredit = label(m.body, "Photo: Frank Adams", 1280, 939, 588, 38, 20, m.colors.soft)
    m.photoCredit.horizAlign = "right"
    block(m.body, 0, 976, 1920, 6, m.colors.navy)
    m.photoPending = picture(m.body, "", 0, 130, 1920, 808)
    m.photoPending.opacity = 0
    m.photoPending.ObserveField("loadStatus", "photoLoaded")
    m.photoPending.uri = url
end sub

sub photoLoaded(event as object)
    if m.slide.kind <> "photo" or m.slide.item = invalid then return
    if event.GetData() = "ready" and m.photoPending.loadStatus = "ready"
        m.photoPending.opacity = 1
        m.photo.opacity = 0
        m.photoTitle.text = m.slide.item.title
        m.photoCredit.text = "Photo: Frank Adams"
        if strOr(m.slide.item.date) <> "" then m.photoCredit.text += "  •  " + m.slide.item.date
    end if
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
    picture(m.body, "pkg:/images/hub.png", 1336, 484, 136, 136)
    m.dinnerStatus = label(m.body, "SPINNING…", 80, 573, 950, 67, 38, m.colors.gold, true)
    m.dinnerName = label(m.body, "", 80, 622, 935, 139, 54, m.colors.white, true, 2)
    m.dinnerDetails = label(m.body, "", 80, 750, 935, 52, 30, m.colors.soft, false, 2)
    m.wheelStop = 6.2831853 * (3 + (Rnd(8) - 1) / 8) + 0.12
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
        end if
    end if
end sub

sub renderTransit()
    map = CreateObject("roSGNode", "Group")
    map.translation = [47,196]
    map.clippingRect = [0,0,1060,640]
    m.body.AppendChild(map)
    picture(map, "pkg:/images/map.jpg", 0, 0, 1060, 640, "scaleToFill")
    scaleX = 1060 / 656
    scaleY = 640 / 396
    tileStamp = Int(utcNow().AsSeconds() / 300).ToStr()
    m.trafficTiles = []
    for row = 0 to 1
        for col = 0 to 2
            z = 13
            tileX = 2474 + col
            tileY = 3034 + row
            url = "https://norwood-tomtom.frankpadams.workers.dev/traffic/" + z.ToStr()+"/"+tileX.ToStr()+"/"+tileY.ToStr()+".png?v="+tileStamp
            tile = picture(map, url, (col*256-112)*scaleX, (row*256-70)*scaleY, 256*scaleX, 256*scaleY, "scaleToFill")
            m.trafficTiles.Push(tile)
        end for
    end for
    m.markers = CreateObject("roSGNode", "Group")
    map.AppendChild(m.markers)
    m.transitBoard = CreateObject("roSGNode", "Group")
    m.body.AppendChild(m.transitBoard)
    label(m.body, "34E bus · arrow shows direction", 47, 839, 470, 42, 28, "0xFF7EC5FF", true)
    label(m.body, "Commuter rail train  •  Rail station", 534, 839, 600, 42, 28, "0xE3C4FFFF", true)
    m.serviceLabel = label(m.body, "", 47, 884, 1826, 84, 24, m.colors.soft, false, 3)
    renderTransitBoard()
end sub

function mapPoint(lat as double, lon as double) as object
    rad = lat * 0.0174532925199433
    sinLat = Sin(rad)
    tx = (lon + 180) / 360 * 2097152 - 2474 * 256 - 112
    ty = (0.5 - Log((1 + sinLat)/(1 - sinLat)) / 12.5663706143592) * 2097152 - 3034 * 256 - 70
    return [tx * 1060 / 656, ty * 640 / 396]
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
        for direction = 0 to 1
            text = "From South Station"
            if direction = 1 then text = "Toward South Station"
            live = departure(prediction, direction, now)
            planned = departure(schedule, direction, now)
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
            else if not recent(prediction, 120) and not recent(schedule, 120)
                timeText = "Unavailable"
            end if
            lineY = y + 53 + direction * 54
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
            if isBus and p.bearing <> invalid
                arrow = picture(m.markers, "pkg:/images/bus-arrow.png", point[0]-25, point[1]-25, 50,50)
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

function departure(key as string, direction as integer, now as double) as double
    if not recent(key, 120) or m.snapshot[key].data = invalid then return 0
    best = 0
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
