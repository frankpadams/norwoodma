sub init()
    m.body = m.top.findNode("body")
    m.heading = m.top.findNode("heading")
    m.advance = m.top.findNode("advance")
    m.refresh = m.top.findNode("refresh")
    m.tick = m.top.findNode("tick")
    m.spin = m.top.findNode("spin")
    m.advance.observeField("fire","nextSlide")
    m.refresh.observeField("fire","loadFeed")
    m.tick.observeField("fire","updateClock")
    m.spin.observeField("fire","spinTick")
    m.slides = []
    m.etag = ""
    m.modified = ""
    m.restaurants = []
    m.task = invalid
    m.index = 0
    m.backgrounds = []
    m.photoIndex = 0
    m.assetTask = invalid
    m.logoTask = invalid
    m.paused = false
    m.heading.text = "Norwood community information"
    addLine("Connecting to Norwood.ma...",0)
    drawQr()
    loadLogo()
    m.top.setFocus(true)
    m.refresh.control = "start"
    m.tick.control = "start"
    updateClock()
    cached = ReadAsciiFile("tmp:/norwood-feed.json")
    if cached = "" then cached = ReadAsciiFile("pkg:/assets/demo-feed.json")
    if cached <> ""
        data = ParseJson(cached)
        if type(data) = "roAssociativeArray" then applyFeed(data)
    end if
    loadFeed()
end sub
sub updateClock()
    d = CreateObject("roDateTime")
    d.ToLocalTime()
    m.top.findNode("clock").text = d.AsTimeString("short")
end sub
sub loadFeed()
    if m.task <> invalid
        if m.task.state = "run" then return
    end if
    m.task = CreateObject("roSGNode","FeedTask")
    m.task.etag = m.etag
    m.task.modified = m.modified
    m.task.observeField("payload","receiveFeed")
    m.task.control = "run"
end sub
sub receiveFeed()
    m.etag = m.task.etag
    m.modified = m.task.modified
    applyFeed(m.task.payload)
end sub
sub applyFeed(p as object)
    if p = invalid or p.slides = invalid then return
    if p.slides.Count() = 0 then return
    first = m.slides.Count() = 0
    m.slides = []
    for each item in p.slides
        if item.type <> "dinner" then m.slides.Push(item)
    end for
    if m.slides.Count() = 0 then return
    if p.refreshSeconds <> invalid
        seconds = p.refreshSeconds
        if seconds >= 300 and seconds <= 3600
            m.refresh.control = "stop"
            m.refresh.duration = seconds + Rnd(30)
            m.refresh.control = "start"
        end if
    end if
    if p.backgrounds <> invalid then m.backgrounds = p.backgrounds
    if p.restaurants <> invalid then m.restaurants = p.restaurants
    if first
        m.index = Rnd(m.slides.Count())-1
        nextSlide()
    end if
end sub
sub clearBody()
    while m.body.GetChildCount() > 0
        m.body.RemoveChildIndex(0)
    end while
end sub
function addLine(t as string,y as float) as object
    n = m.body.CreateChild("Label")
    n.translation = [0,y]
    n.width = 1150
    n.height = 52
    n.font = "font:MediumSystemFont"
    n.text = t
    return n
end function
sub nextSlide()
    m.spin.control = "stop"
    m.advance.control = "stop"
    if m.slides.Count() = 0 then return
    if m.index >= m.slides.Count() then m.index = 0
    s = m.slides[m.index]
    m.index = m.index+1
    m.current = s
    clearBody()
    m.heading.text = s.title
    m.heading.visible = true
    m.top.findNode("eyebrow").visible = true
    m.top.findNode("credit").text = ""
    setBackdrop(s)
    labels = {news:"LOCAL NEWS", events:"AROUND TOWN", fundraisers:"SUPPORT OUR COMMUNITY", trivia:"NORWOOD TRIVIA", weather:"FIVE-DAY FORECAST", photos:"NORWOOD IN PICTURES", station:"OUR TOWN. ONLINE."}
    prefixes = {news:"For more news, visit: ", events:"For more events, visit: ", fundraisers:"For more ways to give, visit: ", trivia:"For more trivia, visit: ", weather:"For more local weather information, visit: ", map:"For the full Norwood Super Map, visit: "}
    eyebrow = labels[s.type]
    if eyebrow = invalid then eyebrow = "NORWOOD.MA"
    m.top.findNode("eyebrow").text = eyebrow
    prefix = prefixes[s.type]
    if prefix = invalid then prefix = ""
    if s.footerPrefix <> invalid then prefix = s.footerPrefix
    m.top.findNode("footer").text = prefix + "www.Norwood.ma"
    if s.type = "photos"
        m.heading.visible = false
        m.top.findNode("eyebrow").visible = false
        if s.credit <> invalid then m.top.findNode("credit").text = s.title + "  •  " + s.credit
    else if s.type = "dinner"
        startSpin()
    else
        if s.image <> invalid and s.image <> ""
            pic = m.body.CreateChild("Poster")
            pic.uri = s.image
            pic.width = 600
            pic.height = 380
            pic.loadDisplayMode = "scaleToFit"
        else if s.lines <> invalid
            if s.type = "news" or s.type = "events" or s.type = "fundraisers"
                i = 0
                for each line in s.lines
                    if i < 8
                        x = (i mod 2)*605
                        y = Int(i/2)*98
                        tile = m.body.CreateChild("Rectangle")
                        tile.translation = [x,y]
                        tile.width = 580
                        tile.height = 90
                        tile.color = "0x0A2744C8"
                        label = m.body.CreateChild("Label")
                        label.translation = [x+12,y+7]
                        label.width = 556
                        label.height = 76
                        label.wrap = true
                        label.font = "font:SmallBoldSystemFont"
                        label.text = line
                    end if
                    i = i+1
                end for
            else if s.type = "trivia" and s.lines.Count() = 4
                i = 0
                for each line in s.lines
                    x = (i mod 2)*605
                    y = Int(i/2)*155
                    tile = m.body.CreateChild("Rectangle")
                    tile.translation = [x,y]
                    tile.width = 580
                    tile.height = 135
                    tile.color = "0x103456E8"
                    label = m.body.CreateChild("Label")
                    label.translation = [x+22,y+12]
                    label.width = 536
                    label.height = 110
                    label.wrap = true
                    label.font = "font:MediumBoldSystemFont"
                    label.text = line
                    i = i+1
                end for
            else
                y = 0
                for each line in s.lines
                    if y < 390
                        label = addLine(line,y)
                        label.wrap = true
                    end if
                    y = y+70
                end for
            end if
        end if
    end if
    seconds = 20
    if s.seconds <> invalid then seconds = s.seconds
    if seconds < 5 then seconds = 5
    m.advance.duration = seconds
    if not m.paused then m.advance.control = "start"
end sub
sub startSpin()
    clearBody()
    m.spinLabel = addLine("Choosing a local restaurant...",125)
    m.spinLabel.font = "font:LargeBoldSystemFont"
    addLine("Press OK to spin again",290)
    m.spinCount = 0
    if m.restaurants = invalid then return
    if m.restaurants.Count() = 0 then return
    m.spin.control = "start"
end sub
sub spinTick()
    m.spinCount = m.spinCount+1
    r = m.restaurants[Rnd(m.restaurants.Count())-1]
    m.spinLabel.text = r
    if m.spinCount >= 20
        m.spin.control = "stop"
        m.spinLabel.color = "0xF2C95CFF"
    end if
end sub
function onKeyEvent(key as string, press as boolean) as boolean
    if not press then return false
    if key = "left"
        m.index = m.index - 2
        if m.index < 0 then m.index = m.slides.Count() + m.index
        nextSlide()
        return true
    end if
    if key = "right"
        nextSlide()
        return true
    end if
    if key = "OK" or key = "ok"
        if m.current <> invalid
            if m.current.type = "dinner"
                startSpin()
                m.advance.control = "stop"
                m.advance.control = "start"
                return true
            end if
        end if
    end if
    if LCase(key) = "ok"
        m.paused = not m.paused
        if m.paused
            m.advance.control = "stop"
        else
            m.advance.control = "start"
        end if
        return true
    end if
    return false
end function

sub drawQr()
    group = m.top.findNode("qr")
    bg = group.CreateChild("Rectangle")
    bg.width = 55.5
    bg.height = 55.5
    bg.color = "0xFFFFFFFF"
    rows = ["0000000000000000000000000000000000000","0000000000000000000000000000000000000","0000000000000000000000000000000000000","0000000000000000000000000000000000000","0000111111101000000110001011111110000","0000100000101111101101000010000010000","0000101110100110111100001010111010000","0000101110101111100010001010111010000","0000101110100110110000010010111010000","0000100000100111101000011010000010000","0000111111101010101010101011111110000","0000000000001011111001110000000000000","0000101101110100111011000010010110000","0000111110010110000111010111100010000","0000101000100010101101000111101100000","0000000110001101111100011001100010000","0000001001100111000011100000011000000","0000000110011101010001110010001110000","0000011101101110101001111111001110000","0000010100001011010100111000100100000","0000111010111110100001101101110100000","0000000100001101010000101001011100000","0000101001101101100000101001001000000","0000000101011111000111101001001000000","0000010011110010010100011111111000000","0000000000001110011101101000111110000","0000111111101011010010111010110100000","0000100000101011100011001000110100000","0000101110100111001100001111101110000","0000101110101000111011001001110100000","0000101110101110000110010001001010000","0000100000100101111010011011010100000","0000111111101010011111011011010100000","0000000000000000000000000000000000000","0000000000000000000000000000000000000","0000000000000000000000000000000000000","0000000000000000000000000000000000000"]
    for y = 0 to 36
        x = 0
        while x < 37
            if Mid(rows[y],x+1,1) = "1"
                startX = x
                while x < 37
                    if Mid(rows[y],x+1,1) <> "1" then exit while
                    x = x+1
                end while
                rect = group.CreateChild("Rectangle")
                rect.translation = [startX*1.5,y*1.5]
                rect.width = (x-startX)*1.5
                rect.height = 1.5
                rect.color = "0x000000FF"
            else
                x = x+1
            end if
        end while
    end for
end sub

sub loadLogo()
    m.logoTask = CreateObject("roSGNode","AssetTask")
    m.logoTask.url = "https://www.norwood.ma/assets/logo-dark-approved.png"
    m.logoTask.cacheKey = "logo-v1.png"
    m.logoTask.observeField("localUri","logoReady")
    m.logoTask.control = "run"
end sub
sub logoReady()
    if m.logoTask.localUri <> ""
        m.top.findNode("logo").uri = m.logoTask.localUri
        m.top.findNode("logo").visible = true
        m.top.findNode("wordmark").visible = false
    end if
end sub
sub setBackdrop(s as object)
    m.top.findNode("shade").visible = s.type <> "photos"
    bg = invalid
    if s.type = "photos"
        if s.asset <> invalid then bg = s.asset
    else if m.backgrounds.Count() > 0
        bg = m.backgrounds[m.photoIndex mod m.backgrounds.Count()]
        m.photoIndex = m.photoIndex+1
    end if
    if bg = invalid then return
    if m.assetTask <> invalid
        if m.assetTask.state = "run" then return
    end if
    m.assetTask = CreateObject("roSGNode","AssetTask")
    m.assetTask.url = bg.url
    m.assetTask.cacheKey = bg.key
    m.assetTask.observeField("localUri","backdropReady")
    m.assetTask.control = "run"
end sub
sub backdropReady()
    if m.assetTask.localUri <> "" then m.top.findNode("backdrop").uri = m.assetTask.localUri
end sub
