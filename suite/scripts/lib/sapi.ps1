# Speaks each sentence to its own WAV with the Windows voice (System.Speech, built into Windows), and reports each
# word's place in the audio from the voice's own word-boundary events. Input: a JSON file
# { "voice": "Microsoft Zira Desktop" | "", "rate": -10..10, "sentences": ["..."], "outDir": "..." }.
# Output: <outDir>/sapi.json: { "voices": [...], "segments": [{ "file", "words": [{ "text", "start", "at", "length" }] }] }.
# With -ListVoices, the voices are written over -InputFile instead.
param([Parameter(Mandatory = $true)][string]$InputFile, [switch]$ListVoices)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
Add-Type -ReferencedAssemblies System.Speech -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Speech.Synthesis;
public class StudioWordTimer {
  public readonly List<object[]> Words = new List<object[]>();
  private readonly object gate = new object();
  public void Attach(SpeechSynthesizer synth) {
    synth.SpeakProgress += (sender, e) => {
      lock (gate) { Words.Add(new object[] { e.Text, e.AudioPosition.TotalSeconds, e.CharacterPosition, e.CharacterCount }); }
    };
  }
  public void Clear() { lock (gate) { Words.Clear(); } }
}
'@
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voices = @($synth.GetInstalledVoices() | Where-Object { $_.Enabled } | ForEach-Object {
    @{ name = $_.VoiceInfo.Name; culture = $_.VoiceInfo.Culture.Name; gender = "$($_.VoiceInfo.Gender)" }
  })
$utf8 = New-Object System.Text.UTF8Encoding $false
if ($ListVoices) {
  [System.IO.File]::WriteAllText($InputFile, (@{ voices = $voices } | ConvertTo-Json -Depth 5 -Compress), $utf8)
  exit 0
}
$job = Get-Content -Raw -Encoding UTF8 $InputFile | ConvertFrom-Json
if ($job.voice) { $synth.SelectVoice([string]$job.voice) }
if ($null -ne $job.rate) { $synth.Rate = [int]$job.rate }
# The voice's word positions are counted in its own sample rate, so the file is written at that rate too.
$native = @($synth.Voice.SupportedAudioFormats | Select-Object -First 1)
$rate = if ($native.Count -gt 0 -and $native[0].SamplesPerSecond -gt 0) { $native[0].SamplesPerSecond } else { 16000 }
$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo($rate, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
$timer = New-Object StudioWordTimer
$timer.Attach($synth)
$segments = @()
$i = 0
foreach ($sentence in $job.sentences) {
  $file = Join-Path $job.outDir ('seg-{0:D3}.wav' -f $i)
  $synth.SetOutputToWaveFile($file, $format)
  $timer.Clear()
  $synth.Speak([string]$sentence)
  $synth.SetOutputToNull()
  $words = @($timer.Words | ForEach-Object { @{ text = $_[0]; start = [math]::Round($_[1], 3); at = $_[2]; length = $_[3] } })
  $segments += @{ file = $file; words = $words }
  $i++
}
$synth.Dispose()
[System.IO.File]::WriteAllText((Join-Path $job.outDir 'sapi.json'), (@{ voices = $voices; segments = $segments } | ConvertTo-Json -Depth 6 -Compress), $utf8)
