using Microsoft.Win32;
namespace NorwoodTVSaver;
internal sealed class Settings {
    public static readonly string[] ModuleKeys={"news","events","weather","transit","fundraisers","photos","trivia","gas","hey","dinner"};
    private const string Key=@"Software\NorwoodMA\TVSaver";
    public int Speed=15;
    public string Theme="auto";
    public bool Qr=true,Clock=true,PrimaryOnly=false;
    public HashSet<string> Modules=new(ModuleKeys,StringComparer.Ordinal);
    public static Settings Load(){
        var s=new Settings();
        try{using var k=Registry.CurrentUser.OpenSubKey(Key);if(k is null)return s;
            if(k.GetValue("Speed") is int speed && new[]{8,15,30}.Contains(speed))s.Speed=speed;
            if(k.GetValue("Theme") is string theme && new[]{"auto","dark","light"}.Contains(theme))s.Theme=theme;
            s.Qr=!Equals(k.GetValue("Qr"),0);s.Clock=!Equals(k.GetValue("Clock"),0);s.PrimaryOnly=Equals(k.GetValue("PrimaryOnly"),1);
            if(k.GetValue("Modules") is string modules)s.Modules=new HashSet<string>(modules.Split(',').Where(ModuleKeys.Contains),StringComparer.Ordinal);
        }catch{}return s;
    }
    public void Save(){using var k=Registry.CurrentUser.CreateSubKey(Key);
        k.SetValue("Speed",Speed);k.SetValue("Theme",Theme);k.SetValue("Qr",Qr?1:0);k.SetValue("Clock",Clock?1:0);k.SetValue("PrimaryOnly",PrimaryOnly?1:0);k.SetValue("Modules",string.Join(",",ModuleKeys.Where(Modules.Contains)));}
    public Uri Feed=>new("https://norwood.ma/tv/?desktop=1&speed="+Speed+"&theme="+Uri.EscapeDataString(Theme)+"&qr="+(Qr?"1":"0")+"&clock="+(Clock?"1":"0")+"&modules="+Uri.EscapeDataString(string.Join(",",ModuleKeys.Where(Modules.Contains))));
}
