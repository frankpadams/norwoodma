sub init()
    m.top.functionName = "refresh"
end sub

sub refresh()
    kind = LCase(m.top.kind)
    site = "https://norwood.ma/"
    nws = "https://api.weather.gov/"
    m.port = CreateObject("roMessagePort")
    urls = {}
    if kind = "town"
        urls = {news:site+"data/news-data.js", civic:site+"data/civic-notices.json", homepage:site, tvsettings:site+"tv/roku-settings.json", events:site+"data/events.json", regional:site+"data/regional-events.json", photos:site+"data/hero-photos-data.js", giving:site+"fundraising.html", restaurants:site+"data/restaurants.json", trivia:site+"data/trivia-questions.js"}
    else if kind = "community"
        ' Dedicated request: large town feeds cannot starve time-sensitive notices.
        urls = {community:site+"data/tv-community.json"}
    else if kind = "alerts"
        urls = {local:site+"data/alerts.json", weather:nws+"alerts/active?point=42.1945,-71.1995"}
    else if kind = "weather"
        urls = {points:nws+"points/42.1945,-71.1995", current:nws+"stations/KOWD/observations/latest", river:"https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-01105000&parameter_code=00060,00065&limit=10", backup:"https://api.open-meteo.com/v1/forecast?latitude=42.1945&longitude=-71.1995&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&temperature_unit=fahrenheit&timezone=America%2FNew_York&forecast_days=5"}
        now = utcNow()
        endIso = now.ToISOString()
        now.FromSeconds(now.AsSeconds() - 604800)
        since = now.ToISOString()
        urls.history = "https://api.waterdata.usgs.gov/ogcapi/v1/collections/continuous/items?f=json&monitoring_location_id=USGS-01105000&parameter_code=00065&datetime=" + since + "%2F" + endIso + "&limit=1000"
    else if kind = "transit" or kind = "railschedule"
        mbta = "https://api-v3.mbta.com/"
        if kind = "transit"
            urls = {vehicles:mbta+"vehicles?filter%5Broute%5D=34E,CR-Franklin", service:mbta+"alerts?filter%5Broute%5D=34E,CR-Franklin"}
        end if
        stops = ["place-FB-0143", "place-FB-0148", "place-FB-0166"]
        serviceDay = eastern(utcNow().AsSeconds())
        today = Left(serviceDay.ToISOString(), 10)
        serviceDay.FromISO8601String(today + "T12:00:00Z")
        serviceDay.FromSeconds(serviceDay.AsSeconds() + 86400)
        tomorrow = Left(serviceDay.ToISOString(), 10)
        for i = 0 to 2
            query = "?filter%5Broute%5D=CR-Franklin&filter%5Bstop%5D=" + stops[i] + "&page%5Blimit%5D=100&include=trip"
            if kind = "transit"
                urls["prediction" + i.ToStr()] = mbta + "predictions" + query
            else
                dateFilter = "&filter%5Bdate%5D="
                urls["schedule" + i.ToStr()] = mbta + "schedules" + query + dateFilter + today
                urls["tomorrow" + i.ToStr()] = mbta + "schedules" + query + dateFilter + tomorrow
            end if
        end for
    end if
    ' For owner-hosted feeds, try the primary first; retry only unsuccessful
    ' entries against the public GitHub repository (not Pages, which redirects).
    failed = fetchBatch(kind, urls, 7000, false)
    mirror = {}
    for each key in failed
        url = failed[key]
        if Left(url, Len(site)) = site
            path = Mid(url, Len(site)+1)
            if path = "" then path = "index.html"
            mirror[key] = "https://raw.githubusercontent.com/frankpadams/norwoodma/main/" + path
        end if
    end for
    if mirror.Count() > 0 then failed = fetchBatch(kind, mirror, 14000, true)
end sub

function fetchBatch(kind as string, urls as object, timeoutMs as integer, mirrored as boolean) as object
    requests = {}
    failed = {}
    for each key in urls
        failed[key] = urls[key]
        request = CreateObject("roUrlTransfer")
        request.SetCertificatesFile("common:/certs/ca-bundle.crt")
        request.SetPort(m.port)
        request.SetUrl(urls[key])
        request.AddHeader("User-Agent", "Norwood.ma-TV-Roku/1.0 (https://norwood.ma/tv/)")
        if request.AsyncGetToString() then requests[request.GetIdentity().ToStr()] = {request:request,key:key}
    end for
    deadline = CreateObject("roTimespan")
    ' External live feeds retain their original 14-second time allowance.
    if kind = "weather" or kind = "transit" or kind = "railschedule" or kind = "alerts" then timeoutMs = 14000
    while requests.Count() > 0 and deadline.TotalMilliseconds() < timeoutMs
        event = wait(250, m.port)
        if type(event) = "roUrlEvent"
            id = event.GetSourceIdentity().ToStr()
            entry = requests[id]
            if entry <> invalid
                requests.Delete(id)
                if event.GetResponseCode() = 200
                    value = decode(entry.key, event.GetString())
                    if feedValueValid(entry.key,value)
                        failed.Delete(entry.key)
                        if entry.key = "points" and value.properties <> invalid and value.properties.forecast <> invalid
                            request = CreateObject("roUrlTransfer")
                            request.SetCertificatesFile("common:/certs/ca-bundle.crt")
                            request.SetPort(m.port)
                            request.AddHeader("User-Agent", "Norwood.ma-TV-Roku/1.0 (https://norwood.ma/tv/)")
                            request.SetUrl(value.properties.forecast)
                            if request.AsyncGetToString() then requests[request.GetIdentity().ToStr()] = {request:request,key:"forecast"}
                        else
                            m.top.result = {kind:kind, key:entry.key, value:value, mirrored:mirrored}
                        end if
                    end if
                end if
            end if
        end if
    end while
    for each id in requests
        requests[id].request.AsyncCancel()
    end for
    return failed
end function

function feedValueValid(key as string, value as dynamic) as boolean
    if value = invalid then return false
    if key = "homepage" then return GetInterface(value,"ifString") <> invalid
    if key = "civic" then return type(value) = "roArray" or type(value) = "roAssociativeArray"
    if key = "news" or key = "events" or key = "regional" or key = "photos" or key = "giving" or key = "restaurants" or key = "trivia" or key = "local" or key = "history"
        return type(value) = "roArray"
    end if
    if type(value) <> "roAssociativeArray" then return false
    if key = "community"
        generated = strOr(value.generated_at)
        if generated = "" then return false
        age = utcNow().AsSeconds() - epoch(generated)
        return age >= -300 and age <= 43200
    end if
    if key = "tvsettings" then return type(value.slideEnabled) = "roAssociativeArray"
    return true
end function

function decode(key as string, body as string) as dynamic
    if key = "giving"
        if Instr(1,body,"<!-- BEGIN GENERATED CURRENT FUNDRAISERS -->") = 0 or Instr(1,body,"<!-- END GENERATED CURRENT FUNDRAISERS -->") = 0 then return invalid
        return parseGiving(body)
    end if
    if key = "homepage"
        if Instr(1,LCase(body),"<html") = 0 or Instr(1,LCase(body),"norwood.ma") = 0 then return invalid
        return capture(body, "(?s)data-home-notice=.overnight-parking.[^>]*>.*?<strong>(Overnight parking restrictions in effect until [^<]+)</strong>")
    end if
    if key = "history" then return riverSamples(body)
    if key = "trivia"
        ' Convert the site's data-only JS object keys; never execute downloaded code.
        keys = CreateObject("roRegex", "([{,]\s*)(q|a|c|cat|fact|src|id|difficulty|image|imageAlt)\s*:", "")
        body = keys.ReplaceAll(body, Chr(92) + "1" + Chr(34) + Chr(92) + "2" + Chr(34) + ":")
    end if
    if key = "trivia" or key = "news" or key = "photos"
        start = Instr(1, body, "[")
        if start = 0 then return invalid
        body = Mid(body, start)
        endPattern = CreateObject("roRegex", ";\s*$", "")
        body = endPattern.Replace(body, "")
        if key = "trivia"
            trailing = CreateObject("roRegex", ",(\s*[}\]])", "")
            body = trailing.ReplaceAll(body, Chr(92) + "1")
        end if
    end if
    return ParseJson(body)
end function

function htmlText(text as string) as string
    text = CreateObject("roRegex", "<[^>]*>", "").ReplaceAll(text, "")
    entities = {"&amp;":"&", "&quot;":Chr(34), "&#x27;":"'", "&#39;":"'", "&lt;":"<", "&gt;":">", "&nbsp;":" "}
    for each key in entities
        text = CreateObject("roRegex", key, "").ReplaceAll(text, entities[key])
    end for
    return text.Trim()
end function

function capture(text as string, pattern as string) as string
    match = CreateObject("roRegex", pattern, "i").Match(text)
    if match.Count() > 1 then return htmlText(match[1])
    return ""
end function

function parseGiving(body as string) as dynamic
    sections = body.Split("<!-- BEGIN GENERATED CURRENT FUNDRAISERS -->")
    if sections.Count() <> 2 then return invalid
    body = sections[1].Split("<!-- END GENERATED CURRENT FUNDRAISERS -->")[0]
    matches = CreateObject("roRegex", "(?s)<article\b([^>]*)>(.*?)</article>", "i").MatchAll(body)
    rows = []
    for each match in matches
        attributes = match[1]
        if CreateObject("roRegex", "\bhidden\b", "i").IsMatch(attributes)
            continue for
        end if
        title = capture(match[2], "(?s)<h3[^>]*>(.*?)</h3>")
        if title = ""
            continue for
        end if
        rows.Push({title:title, date:capture(match[2], "(?s)class=.date.[^>]*>(.*?)</div>"), organizer:capture(match[2], "(?s)class=.fundraiser-organizer.[^>]*>(.*?)</p>"), endDate:capture(attributes, "data-fundraiser-end=.([^" + Chr(34) + "]*)"), endTime:capture(attributes, "data-fundraiser-end-time=.([^" + Chr(34) + "]*)"), deadline:capture(attributes, "data-fundraiser-deadline=.([^" + Chr(34) + "]*)"), outOfTown:CreateObject("roRegex", "out of town", "i").IsMatch(match[2])})
    end for
    return rows
end function

function riverSamples(body as string) as dynamic
    data = ParseJson(body)
    if data = invalid or data.features = invalid then return invalid
    samples = []
    for each feature in data.features
        p = feature.properties
        if p = invalid then continue for
        height = numberOrInvalid(p.value)
        stamp = strOr(p.time)
        if height = invalid or stamp = "" then continue for
        samples.Push({height:height, time:stamp})
    end for
    samples.SortBy("time")
    if samples.Count() < 2 then return samples
    sampled = []
    for i = 0 to 49
        index = Int(i * (samples.Count() - 1) / 49)
        if sampled.Count() = 0 or sampled.Peek().time <> samples[index].time then sampled.Push(samples[index])
    end for
    return sampled
end function
