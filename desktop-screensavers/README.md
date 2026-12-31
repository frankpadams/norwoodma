# Norwood.ma desktop screensavers — beta 0.1.0

Experimental desktop wrappers for https://norwood.ma/tv/. Both load the live site with opt-in URL preferences; most content changes do not require a new desktop installation. No paid developer credentials or signing certificates are used. The macOS bundle is locally ad hoc signed, not Developer ID signed or notarized. The Windows executable is unsigned.

## Builds
- Windows: .NET 8 SDK, WinForms and WebView2. On Windows run `dotnet publish windows/NorwoodTVSaver.csproj -c Release -r win-x64 --self-contained true`; rename the resulting executable to `NorwoodTV-beta.scr`. Preserve any packaged sidecar files. The Evergreen WebView2 Runtime is required.
- macOS: Xcode on macOS; build the `NorwoodTVSaver` target in `macos/NorwoodTVSaver.xcodeproj` with Release configuration and arm64 and x86_64 architectures. See the workflow for the archive and ad hoc signing commands.
- The [build workflow](../.github/workflows/build-screensaver.yml) produces the two ZIP files and SHA256SUMS.txt on GitHub Releases. Change the beta release tag and package version for subsequent product builds rather than replacing downloads in an already-published release.

## Runtime
Preferences cover slide timing (8, 15, or 30 seconds), theme, QR and clock visibility, selected modules, and primary-monitor-only mode. Native preferences are stored locally (Windows registry / ScreenSaverDefaults on macOS). The feed makes ordinary website requests; no desktop account is needed. Internet connectivity is necessary for up-to-date content. Module preferences apply to ordinary slides; urgent service alerts are retained. QR codes already printed inside source images are not affected by the toggle.

## Testing
The automated builds validate compilation, native packaging and universal Mac architecture. They do not validate interactive installation or real hardware behavior. Test first on a non-work device with saved work. Verify archive checksums, and do not override malware, damaged-file, or organizational security warnings. Test Preview, Settings, display selection, idle activation, exit on movement/keypress, network loss, and newer macOS compatibility. The web preview remains available if installation is not supported.
