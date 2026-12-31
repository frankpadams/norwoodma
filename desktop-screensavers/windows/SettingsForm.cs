namespace NorwoodTVSaver;
internal sealed class SettingsForm:Form {
    private readonly Settings settings;
    public SettingsForm(Settings s){settings=s; Text="Norwood.ma Screensaver — Beta Test"; StartPosition=FormStartPosition.CenterScreen; AutoScaleMode=AutoScaleMode.Dpi; MinimumSize=new Size(460,550); ClientSize=new Size(460,555); FormBorderStyle=FormBorderStyle.Sizable;
        var root=new FlowLayoutPanel{Dock=DockStyle.Fill,FlowDirection=FlowDirection.TopDown,WrapContents=false,AutoScroll=true,Padding=new Padding(18)};Controls.Add(root);
        root.Controls.Add(new Label{Text="Norwood.ma TV preferences",Font=new Font(Font,FontStyle.Bold),AutoSize=true});
        root.Controls.Add(new Label{Text="Slide duration",AutoSize=true});var speed=new ComboBox{DropDownStyle=ComboBoxStyle.DropDownList,Width=175};speed.Items.AddRange(new object[]{8,15,30});speed.SelectedItem=s.Speed;root.Controls.Add(speed);
        root.Controls.Add(new Label{Text="Theme",AutoSize=true});var theme=new ComboBox{DropDownStyle=ComboBoxStyle.DropDownList,Width=175};theme.Items.AddRange(new object[]{"auto","dark","light"});theme.SelectedItem=s.Theme;root.Controls.Add(theme);
        CheckBox Check(string title,bool value){var c=new CheckBox{Text=title,Checked=value,AutoSize=true};root.Controls.Add(c);return c;}
        var qr=Check("Show QR codes",s.Qr);var clock=Check("Show clock and date",s.Clock);var monitor=Check("Primary monitor only (others black)",s.PrimaryOnly);
        root.Controls.Add(new Label{Text="Modules (weather alerts remain enabled)",AutoSize=true,Font=new Font(Font,FontStyle.Bold)});
        var modules=new CheckedListBox{Width=350,Height=180,CheckOnClick=true};foreach(var key in Settings.ModuleKeys)modules.Items.Add(key,s.Modules.Contains(key));root.Controls.Add(modules);
        var row=new FlowLayoutPanel{AutoSize=true};var save=new Button{Text="Save",AutoSize=true};var cancel=new Button{Text="Cancel",DialogResult=DialogResult.Cancel,AutoSize=true};row.Controls.Add(save);row.Controls.Add(cancel);root.Controls.Add(row);AcceptButton=save;CancelButton=cancel;
        save.Click+=(_,_)=>{try{s.Speed=(int)(speed.SelectedItem??15);s.Theme=(string)(theme.SelectedItem??"auto");s.Qr=qr.Checked;s.Clock=clock.Checked;s.PrimaryOnly=monitor.Checked;s.Modules=new HashSet<string>(modules.CheckedItems.Cast<string>(),StringComparer.Ordinal);s.Save();DialogResult=DialogResult.OK;Close();}catch(Exception ex){MessageBox.Show(this,ex.Message,"Could not save preferences");}};
    }
}
