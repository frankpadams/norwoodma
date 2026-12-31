namespace NorwoodTVSaver;
internal static class Program {
    [STAThread] static void Main(string[] args){
        ApplicationConfiguration.Initialize();var settings=Settings.Load();
        string mode=args.Length>0?args[0].ToLowerInvariant():"/c";string[] parts=mode.Split(':',2);mode=parts[0];string handle=parts.Length>1?parts[1]:args.Length>1?args[1]:"";
        if(mode=="/c"||mode=="-c"){Application.Run(new SettingsForm(settings));return;}
        if(mode=="/p"||mode=="-p"){if(!long.TryParse(handle,out var h)||h==0)return;Application.Run(new SaverForm(settings,new Rectangle(0,0,240,135),true,false,new IntPtr(h),()=>{}));return;}
        if(mode!="/s"&&mode!="-s")return;
        using var context=new SaverContext(settings);Application.Run(context);
    }
    sealed class SaverContext:ApplicationContext {
        private readonly List<SaverForm> forms=new();private bool closing;
        public SaverContext(Settings s){Cursor.Hide();foreach(var screen in Screen.AllScreens){var f=new SaverForm(s,screen.Bounds,false,s.PrimaryOnly&&!screen.Primary,IntPtr.Zero,Stop);forms.Add(f);f.FormClosed+=(_,_)=>Stop();f.Show();}}
        private void Stop(){if(closing)return;closing=true;foreach(var f in forms.ToArray())if(!f.IsDisposed)f.Close();Cursor.Show();ExitThread();}
    }
}
