import Cocoa
import ScreenSaver
import WebKit

private let moduleName = "ma.norwood.tvsaver"
private let moduleKeys = ["news","events","weather","transit","fundraisers","photos","trivia","gas","hey","dinner"]
private struct Prefs {
    var speed = 15, theme = "auto", qr = true, clock = true, primaryOnly = false
    var modules = Set(moduleKeys)
    static func load() -> Prefs {
        var p = Prefs()
        guard let d = ScreenSaverDefaults(forModuleWithName: moduleName) else { return p }
        let s = d.integer(forKey: "speed")
        if [8,15,30].contains(s) { p.speed = s }
        if let t = d.string(forKey:"theme"), ["auto","dark","light"].contains(t) { p.theme = t }
        if d.object(forKey:"qr") != nil { p.qr = d.bool(forKey:"qr") }
        if d.object(forKey:"clock") != nil { p.clock = d.bool(forKey:"clock") }
        p.primaryOnly = d.bool(forKey:"primaryOnly")
        if let m = d.stringArray(forKey:"modules") { p.modules = Set(m.filter { moduleKeys.contains($0) }) }
        return p
    }
    func save() {
        guard let d = ScreenSaverDefaults(forModuleWithName: moduleName) else { return }
        d.set(speed,forKey:"speed");d.set(theme,forKey:"theme");d.set(qr,forKey:"qr");d.set(clock,forKey:"clock");d.set(primaryOnly,forKey:"primaryOnly");d.set(moduleKeys.filter { modules.contains($0) },forKey:"modules");d.synchronize()
    }
    var url: URL? {
        var u = URLComponents(string:"https://norwood.ma/tv/")
        u?.queryItems = [URLQueryItem(name:"desktop",value:"1"),URLQueryItem(name:"speed",value:String(speed)),URLQueryItem(name:"theme",value:theme),URLQueryItem(name:"qr",value:qr ? "1":"0"),URLQueryItem(name:"clock",value:clock ? "1":"0"),URLQueryItem(name:"modules",value:moduleKeys.filter { modules.contains($0) }.joined(separator:","))]
        return u?.url
    }
}

private final class PassiveWebView: WKWebView {
    override func hitTest(_ point: NSPoint) -> NSView? { nil }
    override var acceptsFirstResponder: Bool { false }
}

@objc(NorwoodTVSaverView)
public final class NorwoodTVSaverView: ScreenSaverView, WKNavigationDelegate {
    private var web: WKWebView?
    private var fallback: NSTextField?
    private var settingsWindow: NSWindow?
    private var prefs = Prefs.load()
    private var speedPopup: NSPopUpButton?
    private var themePopup: NSPopUpButton?
    private var qrCheck: NSButton?
    private var clockCheck: NSButton?
    private var monitorCheck: NSButton?
    private var moduleChecks: [String:NSButton] = [:]
    public override init?(frame: NSRect, isPreview: Bool) {
        super.init(frame:frame,isPreview:isPreview)
        animationTimeInterval = 1.0
        wantsLayer = true
        layer?.backgroundColor = NSColor.black.cgColor
    }
    public required init?(coder: NSCoder) { super.init(coder:coder) }
    public override func draw(_ rect: NSRect) { NSColor.black.setFill();NSBezierPath(rect:rect).fill() }
    public override func startAnimation() { super.startAnimation();prefs = Prefs.load();startFeed() }
    public override func viewDidMoveToWindow() { super.viewDidMoveToWindow();if isAnimating { startFeed() } }
    public override func stopAnimation() { web?.stopLoading();web?.removeFromSuperview();web=nil;fallback?.removeFromSuperview();fallback=nil;super.stopAnimation() }
    public override func animateOneFrame() {}
    private func startFeed() {
        if !isPreview && prefs.primaryOnly {
            guard let current = window?.screen else { return }
            guard current == NSScreen.screens.first else { web?.stopLoading();web?.removeFromSuperview();web=nil;fallback?.removeFromSuperview();fallback=nil;return }
        }
        if web != nil { return }
        let label = NSTextField(labelWithString:"Norwood.ma • Our Town. Online.\nLoading community information…")
        label.textColor = .white;label.alignment = .center;label.font = NSFont.systemFont(ofSize:isPreview ? 10:22,weight:.semibold);label.maximumNumberOfLines=0
        label.translatesAutoresizingMaskIntoConstraints=false;addSubview(label);NSLayoutConstraint.activate([label.centerXAnchor.constraint(equalTo:centerXAnchor),label.centerYAnchor.constraint(equalTo:centerYAnchor),label.widthAnchor.constraint(lessThanOrEqualTo:widthAnchor,multiplier:0.9)]);fallback=label
        let configuration=WKWebViewConfiguration();configuration.websiteDataStore = .nonPersistent()
        let view=PassiveWebView(frame:bounds,configuration:configuration);view.autoresizingMask=[.width,.height];view.navigationDelegate=self;view.isHidden=true;addSubview(view);web=view
        if let url=prefs.url { view.load(URLRequest(url:url)) }
    }
    public func webView(_ webView:WKWebView,decidePolicyFor navigationAction:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void) {
        if navigationAction.targetFrame == nil { decisionHandler(.cancel);return }
        if navigationAction.targetFrame?.isMainFrame == false { decisionHandler(.cancel);return }
        guard let u=navigationAction.request.url, u.scheme=="https", ["norwood.ma","www.norwood.ma"].contains(u.host ?? ""), ["/tv","/tv/","/tv/index.html"].contains(u.path) else { decisionHandler(.cancel);return }
        decisionHandler(.allow)
    }
    public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { webView.isHidden=false;fallback?.isHidden=true }
    public func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error) { offline() }
    public func webView(_ webView:WKWebView,didFail navigation:WKNavigation!,withError error:Error) { offline() }
    public func webViewWebContentProcessDidTerminate(_ webView:WKWebView) { offline() }
    private func offline(){web?.isHidden=true;fallback?.isHidden=false;fallback?.stringValue="Norwood.ma • Our Town. Online.\nConnection unavailable."}
    public override var hasConfigureSheet: Bool { true }
    public override var configureSheet: NSWindow? {
        if let w=settingsWindow { return w }
        prefs=Prefs.load()
        let w=NSWindow(contentRect:NSRect(x:0,y:0,width:440,height:465),styleMask:[.titled],backing:.buffered,defer:false)
        w.title="Norwood.ma Screensaver — Beta Test";w.isReleasedWhenClosed=false
        let stack=NSStackView();stack.orientation = .vertical;stack.alignment = .leading;stack.spacing=8;stack.edgeInsets=NSEdgeInsets(top:16,left:20,bottom:16,right:20);stack.translatesAutoresizingMaskIntoConstraints=false
        let view=NSView();view.addSubview(stack);NSLayoutConstraint.activate([stack.leadingAnchor.constraint(equalTo:view.leadingAnchor),stack.trailingAnchor.constraint(equalTo:view.trailingAnchor),stack.topAnchor.constraint(equalTo:view.topAnchor),stack.bottomAnchor.constraint(lessThanOrEqualTo:view.bottomAnchor)])
        func row(_ label:String,_ control:NSView){let r=NSStackView(views:[NSTextField(labelWithString:label),control]);r.orientation = .horizontal;r.spacing=10;stack.addArrangedSubview(r)}
        let speed=NSPopUpButton(frame:.zero,pullsDown:false);speed.addItems(withTitles:["8","15","30"]);speed.selectItem(withTitle:String(prefs.speed));speedPopup=speed;row("Slide duration (seconds)",speed)
        let theme=NSPopUpButton(frame:.zero,pullsDown:false);theme.addItems(withTitles:["auto","dark","light"]);theme.selectItem(withTitle:prefs.theme);themePopup=theme;row("Theme",theme)
        func check(_ title:String,_ state:Bool)->NSButton{let b=NSButton(checkboxWithTitle:title,target:nil,action:nil);b.state=state ? .on:.off;stack.addArrangedSubview(b);return b}
        qrCheck=check("Show QR codes",prefs.qr);clockCheck=check("Show clock and date",prefs.clock);monitorCheck=check("Primary monitor only (others black)",prefs.primaryOnly)
        stack.addArrangedSubview(NSTextField(labelWithString:"Modules (weather alerts remain enabled)"))
        for offset in stride(from:0,to:moduleKeys.count,by:2) {
            let cells=moduleKeys[offset..<min(offset+2,moduleKeys.count)].map { key -> NSButton in let b=NSButton(checkboxWithTitle:key.capitalized,target:nil,action:nil);b.state=prefs.modules.contains(key) ? .on:.off;moduleChecks[key]=b;return b }
            let line=NSStackView(views:cells);line.orientation = .horizontal;line.spacing=14;stack.addArrangedSubview(line)
        }
        let cancel=NSButton(title:"Cancel",target:self,action:#selector(cancelPrefs));let save=NSButton(title:"Save",target:self,action:#selector(savePrefs));save.keyEquivalent="\r"
        let buttons=NSStackView(views:[cancel,save]);buttons.orientation = .horizontal;stack.addArrangedSubview(buttons);w.contentView=view;settingsWindow=w;return w
    }
    @objc private func cancelPrefs(){closePrefs()}
    @objc private func savePrefs(){
        prefs.speed=Int(speedPopup?.titleOfSelectedItem ?? "15") ?? 15;prefs.theme=themePopup?.titleOfSelectedItem ?? "auto";prefs.qr=qrCheck?.state == .on;prefs.clock=clockCheck?.state == .on;prefs.primaryOnly=monitorCheck?.state == .on
        prefs.modules=Set(moduleChecks.filter { $0.value.state == .on }.map { $0.key });prefs.save();closePrefs()
    }
    private func closePrefs(){if let w=settingsWindow { if let parent=w.sheetParent { parent.endSheet(w) } else { w.orderOut(nil) } };settingsWindow=nil;moduleChecks.removeAll()}
}
