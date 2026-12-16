sub RunScreenSaver()
    port = CreateObject("roMessagePort")
    screen = CreateObject("roSGScreen")
    screen.SetMessagePort(port)
    scene = screen.CreateScene("NorwoodTV")

    monitor = CreateObject("roAppMemoryMonitor")
    monitorEnabled = false
    if monitor <> invalid
        monitor.SetMessagePort(port)
        monitorEnabled = monitor.EnableMemoryWarningEvent(true)
    end if
    if not monitorEnabled
        deviceInfo = CreateObject("roDeviceInfo")
        deviceInfo.SetMessagePort(port)
        deviceInfo.EnableLowGeneralMemoryEvent(true)
    end if

    screen.Show()
    while true
        message = wait(0, port)
        kind = type(message)
        if kind = "roSGScreenEvent"
            if message.IsScreenClosed() then return
        else if kind = "roAppMemoryNotificationEvent" and monitorEnabled
            percent = message.GetInfo().memoryUsagePercent
            if percent = invalid then percent = monitor.GetMemoryLimitPercent()
            if percent >= 80
                print "Norwood.ma TV memory usage (%)"; percent; " available (KB)"; monitor.GetChannelAvailableMemory()
                print "Norwood.ma TV app memory limits"; FormatJson(monitor.GetChannelMemoryLimit())
            end if
            scene.memoryPressure = percent >= 80
        else if kind = "roDeviceInfoEvent"
            level = message.GetInfo().generalMemoryLevel
            if level <> invalid then scene.memoryPressure = level = "low" or level = "critical"
        end if
    end while
end sub
