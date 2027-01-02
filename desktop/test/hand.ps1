# The real mouse and keyboard in the open program. Only for GitHub's throwaway machine. Run from the folder desktop/test.
# hand.ps1 "click 300 200; key 1B; wait 800; shot name": places are in the window, in the pixels of a page at 100 %, with our bar on top.
param([string]$do)
$ErrorActionPreference = 'Stop'
if (-not $env:GITHUB_ACTIONS) { throw 'Only run this on GitHub' }
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
Add-Type @'
using System; using System.Text; using System.Runtime.InteropServices;
public static class B {
  [StructLayout(LayoutKind.Sequential)] public struct R { public int L, T, X, B; }
  [StructLayout(LayoutKind.Sequential)] public struct P { public int X, Y; }
  public delegate bool F(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr c);
  [DllImport("user32.dll")] static extern bool EnumWindows(F f, IntPtr l);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref P p);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int t, uint f);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] public static extern uint GetDpiForWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
  [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
  public static IntPtr Ours(uint id) { IntPtr got = IntPtr.Zero; EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p); var s = new StringBuilder(99); GetWindowText(h, s, 99); if (p == id && IsWindowVisible(h) && s.ToString() == "Deckbeard") got = h; return true; }, IntPtr.Zero); return got; }
}
'@
[void][B]::SetProcessDpiAwarenessContext([IntPtr]-4)
$h = [B]::Ours((Get-Process deckbeard).Id); if ($h -eq [IntPtr]::Zero) { throw 'No window' }
function Mouse($f, $d = 0) { [B]::mouse_event($f, 0, 0, $d, [UIntPtr]::Zero); Start-Sleep -Milliseconds 50 }
function Press($k) { [B]::keybd_event($k, 0, 0, [UIntPtr]::Zero); [B]::keybd_event($k, 0, 2, [UIntPtr]::Zero); Start-Sleep -Milliseconds 60 }
function Go($x, $y) { $p = New-Object B+P; [void][B]::ClientToScreen($h, [ref]$p); $s = [B]::GetDpiForWindow($h) / 96; [void][B]::SetCursorPos([int]($p.X + [double]$x * $s), [int]($p.Y + [double]$y * $s)); Start-Sleep -Milliseconds 120 }
foreach ($step in ($do -split ';')) {
  $w = @($step.Trim() -split ' ')
  switch ($w[0]) {
    'click' { Go $w[1] $w[2]; Mouse 2; Mouse 4 }
    'double' { Go $w[1] $w[2]; Mouse 2; Mouse 4; Mouse 2; Mouse 4 }
    'move' { Go $w[1] $w[2] }
    'back' { Mouse 0x80 1; Mouse 0x100 1 }   # the back button on the side of a mouse
    'key' { Press ([Convert]::ToByte($w[1], 16)) }
    'with' { $m = [Convert]::ToByte($w[1], 16); [B]::keybd_event($m, 0, 0, [UIntPtr]::Zero); Press ([Convert]::ToByte($w[2], 16)); [B]::keybd_event($m, 0, 2, [UIntPtr]::Zero) }
    'type' { foreach ($c in ($step.Trim().Substring(5).ToUpper().ToCharArray())) { Press ([byte][char]$c) } }
    'wait' { Start-Sleep -Milliseconds ([int]$w[1]) }
    'place' { [void][B]::ShowWindow($h, 9); [void][B]::SetWindowPos($h, [IntPtr]-2, $w[1], $w[2], $w[3], $w[4], 0); [void][B]::SetForegroundWindow($h); Start-Sleep -Milliseconds 900 }
    'front' { [void][B]::SetForegroundWindow($h); Start-Sleep -Milliseconds 300 }
    'size' { $r = New-Object B+R; [void][B]::GetWindowRect($h, [ref]$r); "size $($r.L) $($r.T) $($r.X - $r.L) $($r.B - $r.T) $([B]::IsZoomed($h))" }
    'shot' { $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object Drawing.Bitmap $b.Width, $b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save("$PWD\pictures\$($w[1]).png") }
    default { throw "What is $step" }
  }
}
