# Uses our own top bar like a person, with the real mouse and keyboard, while the program is open.
# Only for GitHub's throwaway machine. Run from the folder desktop/test. -Close also closes the program with its button.
param([string]$name = 'bar', [switch]$Close, [switch]$Quick, [switch]$Look, [int]$Ctrl)
$ErrorActionPreference = 'Stop'
if (-not $env:GITHUB_ACTIONS) { throw 'Only run this on GitHub' }
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
Add-Type @'
using System; using System.Text; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class B {
  [StructLayout(LayoutKind.Sequential)] public struct R { public int L, T, X, B; }
  [StructLayout(LayoutKind.Sequential)] public struct P { public int X, Y; }
  public delegate bool F(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr c);
  [DllImport("user32.dll")] public static extern bool EnumWindows(F f, IntPtr l);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out R r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref P p);
  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(P p);
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int t, uint f);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern uint GetDpiForWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetDesktopWindow();
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
  [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
  [DllImport("user32.dll")] public static extern bool SystemParametersInfo(uint a, int w, IntPtr p, uint f);
  public static IntPtr Ours(uint id) { IntPtr got = IntPtr.Zero; EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p); var s = new StringBuilder(99); GetWindowText(h, s, 99); if (p == id && IsWindowVisible(h) && s.ToString() == "Deckbeard") got = h; return true; }, IntPtr.Zero); return got; }
  public static bool Menu() { bool got = false; EnumWindows((h, l) => { var s = new StringBuilder(99); GetClassName(h, s, 99); if (s.ToString() == "#32768" && IsWindowVisible(h)) got = true; return true; }, IntPtr.Zero); return got; }
}
'@
[void][B]::SetProcessDpiAwarenessContext([IntPtr]-4)
# GitHub's screen is only 1024 wide, and then the buttons are outside it
if ([Windows.Forms.Screen]::PrimaryScreen.Bounds.Width -lt 1600 -and -not $env:BIGGER) {
  Set-DisplayResolution -Width 1920 -Height 1080 -Force | Out-Null; Start-Sleep 3
  $env:BIGGER = 1; $again = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $PSCommandPath, $name); if ($Close) { $again += '-Close' }; if ($Quick) { $again += '-Quick' }; if ($Look) { $again += '-Look' }; if ($Ctrl) { $again += @('-Ctrl', $Ctrl) }
  powershell @again; exit $LASTEXITCODE
}
$screen = New-Object B+R; [void][B]::GetWindowRect([B]::GetDesktopWindow(), [ref]$screen); "  the screen is $($screen.X) x $($screen.B)"; if ($screen.X -lt 1400) { throw 'The screen stays too small to test the bar' }
$h = [B]::Ours((Get-Process deckbeard).Id)
function Box { $r = New-Object B+R; [void][B]::GetWindowRect($h, [ref]$r); $r }
function Inside { $r = New-Object B+R; [void][B]::GetClientRect($h, [ref]$r); $p = New-Object B+P; [void][B]::ClientToScreen($h, [ref]$p); [pscustomobject]@{ X = $p.X; Y = $p.Y; W = $r.X; H = $r.B } }
function Scale { [B]::GetDpiForWindow($h) / 96 }
function Check($ok, $what) { if (-not $ok) { Shot "$name-wrong"; throw "WRONG: $what. Window $((Box | ConvertTo-Json -Compress)), inside $((Inside | ConvertTo-Json -Compress))" }; "  ok: $what" }
function Shot($file) { $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object Drawing.Bitmap $b.Width, $b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save("$PWD\pictures\$file.png") }
function Go($x, $y) { [void][B]::SetCursorPos([int]$x, [int]$y); Start-Sleep -Milliseconds 60 }
function Press($f) { [B]::mouse_event($f, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 60 }
function Click { Press 2; Press 4 }
function Drag($x1, $y1, $x2, $y2) { Go $x1 $y1; Press 2; for ($n = 1; $n -le 20; $n++) { Go ($x1 + ($x2 - $x1) * $n / 20) ($y1 + ($y2 - $y1) * $n / 20) }; Start-Sleep -Milliseconds 500; Press 4; Start-Sleep -Milliseconds 900 }
function Key($k, [switch]$Alt) { if ($Alt) { [B]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 90 }; [B]::keybd_event($k, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 60; [B]::keybd_event($k, 0, 2, [UIntPtr]::Zero); if ($Alt) { Start-Sleep -Milliseconds 60 }; if ($Alt) { [B]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero) }; Start-Sleep -Milliseconds 800 }
function Menu { for ($n = 0; $n -lt 30; $n++) { if ([B]::Menu()) { return $true }; Start-Sleep -Milliseconds 100 }; $false }   # a busy machine needs a moment
function Button($n) { $i = Inside; $s = Scale; [pscustomobject]@{ X = $i.X + $i.W - ($n + 0.5) * 46 * $s; Y = $i.Y + 18 * $s } }   # 0 close, 1 maximize, 2 minimize
function Part($x, $y) { $p = New-Object B+P; $p.X = [int]$x; $p.Y = [int]$y; $at = [B]::WindowFromPoint($p); [int][B]::SendMessage($at, 0x84, [IntPtr]::Zero, [IntPtr](($p.Y -shl 16) -bor ($p.X -band 0xFFFF))) }
function Normal { [void][B]::ShowWindow($h, 9); [void][B]::SetWindowPos($h, [IntPtr]-1, 200, 120, 1100, 720, 0); [void][B]::SetForegroundWindow($h); Go 700 500; Start-Sleep -Milliseconds 900 }
function Parts {
  $i = Inside; $b = Box; $s = Scale
  Check ($i.Y -eq $b.T) 'there is no bar of Windows above ours'
  foreach ($t in @((0, 20, 'close'), (1, 9, 'maximize'), (2, 8, 'minimize'))) { $at = Button $t[0]; Check ((Part $at.X $at.Y) -eq $t[1]) "Windows knows the $($t[2]) button" }
  Check ((Part ($i.X + $i.W / 2) ($i.Y + 18 * $s)) -eq 2) 'the middle moves the window'
  Check ((Part ($i.X + $i.W / 2) ($i.Y + 2)) -eq 12) 'the top edge'
  foreach ($e in @((($b.L + 3), (($b.T + $b.B) / 2), 10, 'left'), (($b.X - 4), (($b.T + $b.B) / 2), 11, 'right'), ((($b.L + $b.X) / 2), ($b.B - 4), 15, 'bottom'))) { Check ((Part $e[0] $e[1]) -eq $e[2]) "the $($e[3]) edge" }
}

if ($Ctrl) { # a real press of Ctrl with a key, in the window
  Normal; $i = Inside; Go ($i.X + 30) ($i.Y + 300); Click; [B]::keybd_event(0x11, 0, 0, [UIntPtr]::Zero); Key $Ctrl; [B]::keybd_event(0x11, 0, 2, [UIntPtr]::Zero); Start-Sleep 1; return
}
if ($Look) { # only pictures: as it opens, with the mouse on the close button, and maximized
  function Open { [void][B]::ShowWindow($h, 9); [void][B]::SetWindowPos($h, [IntPtr]-1, 320, 110, 1280, 820, 0); [void][B]::SetForegroundWindow($h); Go 310 60; Start-Sleep -Milliseconds 1500 }
  Open; Shot "$name"; $at = Button 0; Go $at.X $at.Y; Start-Sleep -Milliseconds 500; Shot "$name-close"
  [void][B]::ShowWindow($h, 3); Go 960 1060; Start-Sleep 2; Shot "$name-maximized"; Open; return
}
if ($Close) {
  Normal; $at = Button 0; Go $at.X $at.Y; Click
  for ($n = 0; $n -lt 20 -and (Get-Process deckbeard -ErrorAction SilentlyContinue); $n++) { Start-Sleep -Milliseconds 500 }
  if (Get-Process deckbeard -ErrorAction SilentlyContinue) { throw 'WRONG: the close button does not close it' }; '  ok: the close button'; return
}

Normal; Parts; Shot "$name-normal"; if ($Quick) { return }
$at = Button 0; Go $at.X $at.Y; Start-Sleep -Milliseconds 500; Shot "$name-close"
$at = Button 1; Go $at.X $at.Y; Start-Sleep -Milliseconds 300; Go ($at.X + 2) $at.Y; Start-Sleep 2; Shot "$name-layouts"; Go 700 500; Start-Sleep -Milliseconds 800

$work = [Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$before = Box; $at = Button 1; Go $at.X $at.Y; Click; Start-Sleep 1; Go 700 500; Start-Sleep -Milliseconds 500
Check ([B]::IsZoomed($h)) 'the maximize button'; $i = Inside
Check ($i.X -eq $work.X -and $i.Y -eq $work.Y -and $i.W -eq $work.Width -and $i.H -eq $work.Height) 'maximized it fills the screen exactly, and the taskbar stays free'; Shot "$name-maximized"
$at = Button 0; Check ((Part ($work.Right - 1) $work.Y) -eq 20) 'the corner of the screen is the close button'
$at = Button 1; Go $at.X $at.Y; Click; Start-Sleep 1; $b = Box; Check (-not [B]::IsZoomed($h) -and $b.L -eq $before.L -and $b.T -eq $before.T -and $b.X -eq $before.X -and $b.B -eq $before.B) 'and back to exactly where it was'

$i = Inside; Drag ($i.X + 400) ($i.Y + 18) ($i.X + 520) ($i.Y + 88); $b = Box
Check ($b.L -eq $before.L + 120 -and $b.T -eq $before.T + 70 -and ($b.X - $b.L) -eq ($before.X - $before.L)) 'dragging moves it'
$i = Inside; Go ($i.X + 400) ($i.Y + 18); Click; Click; Start-Sleep 1; Check ([B]::IsZoomed($h)) 'a double click maximizes'
$i = Inside; Go ($i.X + 400) ($i.Y + 18); Click; Click; Start-Sleep 1; Check (-not [B]::IsZoomed($h)) 'and another one brings it back'
Normal; $i = Inside; Drag ($i.X + 400) ($i.Y + 18) 800 0; Check ([B]::IsZoomed($h)) 'pulled to the top of the screen it maximizes'
Normal; $i = Inside; Drag ($i.X + 400) ($i.Y + 18) 0 400; $b = Box; Key 0x1B; Check ([Math]::Abs(($b.X - $b.L) - $work.Width / 2) -lt 30 -and ($b.B - $b.T) -ge $work.Height - 2) 'pulled to the side it takes half the screen'; Shot "$name-snapped"
Normal; $b = Box; Drag ($b.X - 4) 500 ($b.X + 76) 500; $c = Box; Check ($c.X -eq $b.X + 80 -and $c.L -eq $b.L) 'pulling the right edge'
$b = Box; Drag ($b.L + 3) 500 ($b.L - 57) 500; $c = Box; Check ($c.L -eq $b.L - 60 -and $c.X -eq $b.X) 'pulling the left edge'
$b = Box; Drag 700 ($b.T + 2) 700 ($b.T - 48); $c = Box; Check ($c.T -eq $b.T - 50 -and $c.B -eq $b.B) 'pulling the top edge'
$b = Box; Drag 700 ($b.B - 4) 700 ($b.B + 36); $c = Box; Check ($c.B -eq $b.B + 40) 'pulling the bottom edge'

Normal; Go 700 700; Key 0x20 -Alt; Check (Menu) 'Alt and the space bar open the menu'; Shot "$name-menu"; Key 0x1B; Key 0x1B
$i = Inside; Go ($i.X + 400) ($i.Y + 18); Press 8; Press 16; Start-Sleep -Milliseconds 700; Check (Menu) 'the right mouse button opens the menu'; Shot "$name-right-click"; Key 0x1B
$at = Button 2; Go $at.X $at.Y; Click; Start-Sleep 1; Check ([B]::IsIconic($h)) 'the minimize button'; [void][B]::ShowWindow($h, 9); Start-Sleep 1

# Bigger letters in Windows: 125 and 150 %. Windows can't do that on every machine, so then it says so.
foreach ($step in 1, 2) {
  Normal; $was = Inside; $from = Scale
  [void][B]::SystemParametersInfo(0x9F, $step, [IntPtr]::Zero, 1); Start-Sleep 4; $to = Scale
  if ($to -eq $from) { "  NOT TESTED: this machine stays at $($from * 100) %"; continue }
  $i = Inside; Check ([Math]::Abs($i.W - $was.W * $to / $from) -lt 20) "at $($to * 100) % the window grows along"
  Parts; $at = Button 0; Go $at.X $at.Y; Start-Sleep -Milliseconds 500; Shot "$name-$([int]($to * 100))"
}
[void][B]::SystemParametersInfo(0x9F, 0, [IntPtr]::Zero, 1); Start-Sleep 3; Normal
'The top bar works like one of Windows'
