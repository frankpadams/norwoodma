using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Runtime.InteropServices;
namespace NorwoodTVSaver;
internal sealed class SaverForm:Form {
    private readonly Settings settings; private readonly bool preview,blank;private readonly IntPtr parent;private readonly Action exit;
    private readonly System.Windows.Forms.Timer movement=new(){Interval=100};private Point initial;private DateTime armAt;private bool hiddenCursor;
    [DllImport("user32.dll")] static extern IntPtr SetParent(IntPtr child,IntPtr parent);
    [DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")] static extern IntPtr GetWindowLongPtr(IntPtr hwnd,int nIndex);
    [DllImport("user32.dll",EntryPoint="SetWindowLongPtrW")] static extern IntPtr SetWindowLongPtr(IntPtr hwnd,int nIndex,IntPtr value);
    [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr hwnd,out RECT rect);
    [StructLayout(LayoutKind.Sequential)] struct RECT {public int Left,Top,Right,Bottom;}
    public SaverForm(Settings settings, Rectangle bounds,bool preview,bool blank,IntPtr parent,Action exit){
        this.settings=settings;this.preview=preview;this.blank=blank;this.parent=parent;this.exit=exit;
        FormBorderStyle=FormBorderStyle.None;StartPosition=FormStartPosition.Manual;Bounds=bounds;TopMost=!preview;ShowInTaskbar=false;BackColor=Color.Black;KeyPreview=true;
        KeyDown+=(_,_)=>ExitIfActive();MouseDown+=(_,_)=>ExitIfActive();
        Shown+=async (_,_)=>{
            if(preview){if(parent==IntPtr.Zero||!GetClientRect(parent,out var rect)){Close();return;}long style=GetWindowLongPtr(Handle,-16).ToInt64();SetWindowLongPtr(Handle,-16,new IntPtr((style|0x40000000L)&~0x80000000L));SetParent(Handle,parent);Bounds=new Rectangle(0,0,Math.Max(1,rect.Right),Math.Max(1,rect.Bottom));}
            else{initial=Cursor.Position;armAt=DateTime.UtcNow.AddMilliseconds(700);movement.Tick+=(_,_)=>{var p=Cursor.Position;if(Math.Abs(p.X-initial.X)>10||Math.Abs(p.Y-initial.Y)>10)ExitIfActive();};movement.Start();}
            if(!blank)await StartWebView();
        };
        FormClosed+=(_,_)=>{movement.Stop();movement.Dispose();if(hiddenCursor)Cursor.Show();};
    }
    private void ExitIfActive(){if(!preview&&DateTime.UtcNow>=armAt)exit();}
    private static bool Allowed(string uri)=>Uri.TryCreate(uri,UriKind.Absolute,out var u)&&u.Scheme=="https"&&(u.Host=="norwood.ma"||u.Host=="www.norwood.ma")&&(u.AbsolutePath=="/tv/"||u.AbsolutePath=="/tv"||u.AbsolutePath=="/tv/index.html");
    private async Task StartWebView(){
        var label=new Label{Dock=DockStyle.Fill,Text="Norwood.ma • Our Town. Online.\nLoading community information…",ForeColor=Color.White,BackColor=Color.FromArgb(8,29,50),TextAlign=ContentAlignment.MiddleCenter,Font=new Font("Segoe UI",18)};
        Controls.Add(label);
        WebView2? web=null;
        try{
            var folder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"NorwoodMA","TVSaver","WebView2");Directory.CreateDirectory(folder);
            var env=await CoreWebView2Environment.CreateAsync(userDataFolder:folder);if(IsDisposed)return;
            web=new WebView2{Dock=DockStyle.Fill,Visible=false,DefaultBackgroundColor=Color.Black};Controls.Add(web);
            await web.EnsureCoreWebView2Async(env);if(IsDisposed)return;
            var core=web.CoreWebView2;core.Settings.AreDevToolsEnabled=false;core.Settings.AreDefaultContextMenusEnabled=false;core.Settings.IsStatusBarEnabled=false;core.Settings.IsZoomControlEnabled=false;core.Settings.AreHostObjectsAllowed=false;
            core.NavigationStarting+=(_,e)=>{if(!Allowed(e.Uri))e.Cancel=true;};
            core.NewWindowRequested+=(_,e)=>e.Handled=true;core.DownloadStarting+=(_,e)=>e.Cancel=true;core.PermissionRequested+=(_,e)=>e.State=CoreWebView2PermissionState.Deny;
            core.NavigationCompleted+=(_,e)=>{if(IsDisposed)return;if(e.IsSuccess){web.Visible=true;web.BringToFront();}else label.Text="Norwood.ma • Our Town. Online.\nConnection unavailable. Move the mouse or press a key to exit.";};
            if(!preview){
                web.KeyDown+=(_,_)=>ExitIfActive();
                core.WebMessageReceived+=(_,e)=>{try{if(Allowed(e.Source)&&e.TryGetWebMessageAsString()=="exit")ExitIfActive();}catch(ArgumentException){}};
                await core.AddScriptToExecuteOnDocumentCreatedAsync("(()=>{if(window.top!==window)return;const start=performance.now();const exit=()=>{if(performance.now()-start>=700)window.chrome.webview.postMessage('exit')};window.addEventListener('keydown',exit,true);window.addEventListener('pointerdown',exit,true);let p;window.addEventListener('pointermove',e=>{if(!p){p=[e.screenX,e.screenY];return}if(Math.abs(p[0]-e.screenX)>10||Math.abs(p[1]-e.screenY)>10)exit()},true);})()");
            }
            core.Navigate(settings.Feed.ToString());
        }catch(Exception){if(!IsDisposed){if(web!=null){Controls.Remove(web);web.Dispose();}label.Text="Norwood.ma • Our Town. Online.\nWebView2 Runtime or network unavailable.\nMove the mouse or press a key to exit.";}}
    }
}
