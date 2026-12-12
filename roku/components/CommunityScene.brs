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
    m.heading.text = "Norwood community information"
    addLine("Connecting to Norwood.ma...",0)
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
    m.slides = p.slides
    if p.refreshSeconds <> invalid
        seconds = p.refreshSeconds
        if seconds >= 300 and seconds <= 3600
            m.refresh.control = "stop"
            m.refresh.duration = seconds + Rnd(30)
            m.refresh.control = "start"
        end if
    end if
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
    if s.type = "dinner"
        startSpin()
    else
        if s.image <> invalid and s.image <> ""
            pic = m.body.CreateChild("Poster")
            pic.uri = s.image
            pic.width = 600
            pic.height = 380
            pic.loadDisplayMode = "scaleToFit"
        else if s.lines <> invalid
            y = 0
            for each line in s.lines
                if y < 420 then addLine(line,y)
                y = y+52
            end for
        end if
    end if
    seconds = 20
    if s.seconds <> invalid then seconds = s.seconds
    if seconds < 5 then seconds = 5
    m.advance.duration = seconds
    m.advance.control = "start"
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
    return false
end function
