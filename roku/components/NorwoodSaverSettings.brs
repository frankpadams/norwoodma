sub init()
    m.top.backExitsScene = true
    m.selector = m.top.FindNode("spinnerSelector")
    m.saveStatusLabel = m.top.FindNode("saveStatusLabel")
    updateSpinnerSelection()
    m.selector.ObserveField("checkedItem", "spinnerSelected")
    m.selector.SetFocus(true)
end sub

sub updateSpinnerSelection()
    if m.selector = invalid then return
    index = 0
    if not m.top.showDinnerSpinner then index = 1
    m.selector.checkedItem = index
    m.selector.jumpToItem = index
end sub

sub spinnerSelected()
    selected = m.selector.checkedItem
    if selected <> 0 and selected <> 1 then return
    enabled = selected = 0
    if m.top.showDinnerSpinner <> enabled
        m.top.saveStatus = ""
        m.top.showDinnerSpinner = enabled
    end if
end sub

sub updateSaveStatus()
    if m.saveStatusLabel <> invalid then m.saveStatusLabel.text = m.top.saveStatus
end sub
