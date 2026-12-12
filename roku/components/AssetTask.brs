sub init()
    m.top.functionName = "fetchAsset"
end sub
sub fetchAsset()
    url = m.top.url
    if Left(url,Len("https://www.norwood.ma/")) <> "https://www.norwood.ma/" and Left(url,Len("https://norwood.ma/")) <> "https://norwood.ma/" then return
    key = m.top.cacheKey
    if key = "" then return
    if CreateObject("roRegex","^[A-Za-z0-9_-]+[.](jpg|jpeg|png)$","i").IsMatch(key) = false then return
    fs = CreateObject("roFileSystem")
    folder = "tmp:/norwood-images"
    fs.CreateDirectory(folder)
    path = folder + "/" + key
    if fs.Exists(path)
        m.top.localUri = path
        return
    end if
    files = fs.GetDirectoryListing(folder)
    if files <> invalid
        if files.Count() >= 12
            fs.Delete(folder + "/" + files[0])
        end if
    end if
    x = CreateObject("roUrlTransfer")
    x.SetCertificatesFile("common:/certs/ca-bundle.crt")
    x.InitClientCertificates()
    x.SetUrl(url)
    p = CreateObject("roMessagePort")
    x.SetPort(p)
    pending = path + ".part"
    if x.AsyncGetToFile(pending)
        ev = wait(15000,p)
        if type(ev) = "roUrlEvent"
            if ev.GetResponseCode() = 200
                info = fs.Stat(pending)
                if info <> invalid
                    if info.size > 0 and info.size <= 500000
                        if fs.Rename(pending,path)
                            m.top.localUri = path
                            return
                        end if
                    end if
                end if
            end if
        else
            x.AsyncCancel()
        end if
    end if
    fs.Delete(pending)
end sub
