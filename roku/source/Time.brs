function utcNow() as object
    return CreateObject("roDateTime")
end function

function epoch(iso as dynamic) as double
    if iso = invalid or iso = "" then return 0#
    clock = utcNow()
    clock.FromISO8601String(Left(iso, 19) + "Z")
    result = clock.AsSeconds() + 0#
    offset = Mid(iso, 20, 6)
    if Left(offset, 1) = "-" or Left(offset, 1) = "+"
        seconds = (Int(Val(Mid(offset, 2, 2))) * 60 + Int(Val(Right(offset, 2)))) * 60
        if Left(offset, 1) = "-" then return result + seconds
        return result - seconds
    end if
    return result
end function

function easternOffset(seconds as double) as integer
    clock = utcNow()
    clock.FromSeconds(seconds)
    year = clock.GetYear().ToStr()
    clock.FromISO8601String(year + "-03-01T07:00:00Z")
    spring = clock.AsSeconds() + (((7 - clock.GetDayOfWeek()) mod 7) + 7) * 86400
    clock.FromISO8601String(year + "-11-01T06:00:00Z")
    autumn = clock.AsSeconds() + ((7 - clock.GetDayOfWeek()) mod 7) * 86400
    if seconds >= spring and seconds < autumn then return 14400
    return 18000
end function

function eastern(seconds as double) as object
    clock = utcNow()
    clock.FromSeconds(seconds - easternOffset(seconds))
    return clock
end function

function pad2(number as integer) as string
    return Right("0" + number.ToStr(), 2)
end function

function clockText(clock as object) as string
    hour = clock.GetHours() mod 12
    if hour = 0 then hour = 12
    suffix = " AM"
    if clock.GetHours() >= 12 then suffix = " PM"
    return hour.ToStr() + ":" + pad2(clock.GetMinutes()) + suffix
end function

function compactClockText(clock as object) as string
    stamp = clockText(clock)
    if clock.GetMinutes() = 0
        stamp = Left(stamp, Len(stamp)-6) + Right(stamp, 3)
    end if
    return stamp
end function

function dateText(seconds as double) as string
    clock = eastern(seconds)
    days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    return days[clock.GetDayOfWeek()] + ", " + months[clock.GetMonth() - 1] + " " + clock.GetDayOfMonth().ToStr()
end function

function localEpoch(day as string, timeText as string) as double
    seconds = epoch(day + "T" + Left(timeText, 5) + ":00Z")
    return seconds + easternOffset(seconds + 18000)
end function

function strOr(value as dynamic, fallback = "" as string) as string
    if GetInterface(value, "ifString") = invalid then return fallback
    if value = "" then return fallback
    return value
end function

function nearestInt(value as double) as integer
    return Int(value + 0.5)
end function

' Live APIs can return JSON numbers or numeric strings. Reject everything
' else (including empty/missing readings) before any numeric comparison.
function numberOrInvalid(value as dynamic) as dynamic
    if value = invalid then return invalid
    raw = strOr(value, FormatJson(value)).Trim()
    if raw = "" then return invalid
    if not CreateObject("roRegex", "^[+-]?[0-9]+([.][0-9]+)?([eE][+-]?[0-9]+)?$", "").IsMatch(raw) then return invalid
    return Val(raw)
end function
