# Makes the walkthrough voice files again from the "say" lines of GAME.walk in js/game.js.
# Run it on Windows after changing those lines:  powershell -ExecutionPolicy Bypass -File tools\make-voice.ps1
# It uses the Windows voice "Microsoft Hazel Desktop" (English, UK) if it is installed, otherwise the default voice.
# It overwrites the files named in "audio" (audio/walk-1.wav ... walk-6.wav). Skip it if you use your own recordings.
param([string]$Root = (Split-Path $PSScriptRoot -Parent), [string]$Voice = "Microsoft Hazel Desktop", [int]$Rate = -1)
Add-Type -AssemblyName System.Speech
$js = Get-Content -Raw -Encoding UTF8 (Join-Path $Root "js\game.js")
$parts = [regex]::Matches($js, 'audio:"([^"]+)",say:"([^"]+)"')
if (-not $parts.Count) { throw "No walkthrough lines found in js\game.js" }
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($p in $parts) {
  $file = Join-Path $Root ($p.Groups[1].Value -replace '/', '\')
  $text = $p.Groups[2].Value
  $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
  if ($s.GetInstalledVoices().VoiceInfo.Name -contains $Voice) { $s.SelectVoice($Voice) }
  $s.Rate = $Rate
  $s.SetOutputToWaveFile($file, $fmt); $s.Speak($text); $s.Dispose()
  "{0}  {1}" -f $p.Groups[1].Value, $text
}
