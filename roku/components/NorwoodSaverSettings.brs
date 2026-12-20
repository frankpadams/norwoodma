sub init()
    m.spinnerValue = m.top.FindNode("spinnerValue")
    m.saveStatusLabel = m.top.FindNode("saveStatusLabel")
    updateSpinnerLabel()
    m.top.SetFocus(true)
end sub

sub updateSpinnerLabel()
    if m.spinnerValue = invalid then return
    state = "On"
    if not m.top.showDinnerSpinner then state = "Off"
    m.spinnerValue.text = "Show Dinner Spinner: " + state
end sub

sub updateSaveStatus()
    if m.saveStatusLabel <> invalid then m.saveStatusLabel.text = m.top.saveStatus
end sub

function onKeyEvent(key as string, pressed as boolean) as boolean
    if not pressed then return false
    if key = "OK"
        m.top.saveStatus = ""
        m.top.showDinnerSpinner = not m.top.showDinnerSpinner
        return true
    else if key = "back"
        m.top.closeRequested = true
        return true
    end if
    return false
end function
