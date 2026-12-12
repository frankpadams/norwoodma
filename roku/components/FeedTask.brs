sub init()
    m.top.functionName = "fetchFeed"
end sub
sub fetchFeed()
    x = CreateObject("roUrlTransfer")
    x.SetCertificatesFile("common:/certs/ca-bundle.crt")
    x.InitClientCertificates()
    x.SetUrl("https://www.norwood.ma/tv/channel-feed.json")
    if m.top.etag <> "" then x.AddHeader("If-None-Match",m.top.etag)
    if m.top.modified <> "" then x.AddHeader("If-Modified-Since",m.top.modified)
    x.EnableEncodings(true)
    p = CreateObject("roMessagePort")
    x.SetPort(p)
    if x.AsyncGetToString()
        ev = wait(15000,p)
        if type(ev) = "roUrlEvent"
            code = ev.GetResponseCode()
            m.top.status = code
            if code = 200
                raw = ev.GetString()
                if Len(raw) > 500000 then return
                data = ParseJson(raw)
                if type(data) <> "roAssociativeArray" then return
                if data.slides = invalid then return
                if data.slides.Count() = 0 then return
                headers = ev.GetResponseHeaders()
                for each k in headers
                    if LCase(k) = "etag" then m.top.etag = headers[k]
                    if LCase(k) = "last-modified" then m.top.modified = headers[k]
                end for
                WriteAsciiFile("tmp:/norwood-feed.json",raw)
                m.top.payload = data
            end if
        else
            x.AsyncCancel()
            m.top.status = -1
        end if
    end if
end sub
