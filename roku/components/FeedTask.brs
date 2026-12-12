sub init()
    m.top.functionName = "fetchFeed"
end sub
sub fetchFeed()
    x = CreateObject("roUrlTransfer")
    x.SetCertificatesFile("common:/certs/ca-bundle.crt")
    x.InitClientCertificates()
    x.SetUrl("https://www.norwood.ma/tv/channel-feed.json")
    p = CreateObject("roMessagePort")
    x.SetPort(p)
    if x.AsyncGetToString()
        ev = wait(15000,p)
        if type(ev) = "roUrlEvent"
            if ev.GetResponseCode() = 200
                data = ParseJson(ev.GetString())
                if type(data) = "roAssociativeArray" then m.top.payload = data
            end if
        else
            x.AsyncCancel()
        end if
    end if
end sub
