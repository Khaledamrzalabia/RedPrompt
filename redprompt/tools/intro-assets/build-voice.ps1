# Generate the intro narration (Egyptian Arabic) with an installed Windows voice.
# The "Online" voices synthesize through Microsoft's speech service.
# Output: ./raw/vo-<id>.wav (then run build-score.py). Keep this file saved as UTF-8 with BOM.
param([string]$Voice = "Microsoft Shakir Online")

Add-Type -AssemblyName System.Speech
$out = Join-Path $PSScriptRoot "raw"
New-Item -ItemType Directory -Force $out | Out-Null

# Dry takes; build-score.py masters them. <break> tags give the trailer its pauses.
$lines = [ordered]@{
  "title" = 'فايس سيتي، عامَ ألفٍ وتسعمئةٍ وستةٍ وثمانين. <break time="250ms"/> عمليةُ اختراقٍ كبرى على وشكِ أن تبدأ. <break time="250ms"/> خلفَ واجهةِ المدينةِ الهادئة، تدورُ حربٌ خفيةٌ على المعلومات.'
  "file" = 'العميلُ الوحيدُ الذي كان في انتظارِك، ويسلر، اختفى دونَ أثر. <break time="250ms"/> انقطعت إشارتُه فجأةً، ولا أحدَ يعلمُ أينَ هو، أو مَنِ الذي محا أثرَه.'
  "map" = 'لكنّهُ تركَ خلفَهُ خيطاً واحداً يقودُ إلى الحقيقة. <break time="250ms"/> هذه المدينةُ ليست مجرّدَ شوارع، بل شبكةٌ مترابطةٌ بالكامل. <break time="250ms"/> كلُّ نظامٍ تخترقُه هنا، يفتحُ لكَ الطريقَ إلى النظامِ التالي.'
  "ocean-beach" = 'المحطةُ الأولى: فندقٌ صغيرٌ على الشاطئ، ومنهُ تبدأُ أولى الثغرات.'
  "vcpd-hq" = 'المحطةُ الثانية: مقرُّ الشرطة، حيثُ تُخفى السجلّاتُ والأسرار.'
  "starfish-bridge" = 'المحطةُ الثالثة: بوابةُ ستارفيش، الحاجزُ الفاصلُ نحوَ أصحابِ النفوذ.'
  "downtown-bank" = 'وفي النهاية: البنك المركزي، اتبعْ مسارَ الأموالِ لتصلَ إلى قلبِ الشبكة.'
  "end" = 'ريد برومبت. <break time="250ms"/> اخترقِ المدينة، واعثرْ على ويسلر، قبلَ فواتِ الأوان.'
}

$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.SelectVoice($Voice)
$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(24000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($id in $lines.Keys) {
  $file = Join-Path $out "vo-$id.wav"
  $synth.SetOutputToWaveFile($file, $format)
  $ssml = '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ar-EG"><voice name="' + $Voice + '"><prosody rate="+6%" pitch="-9%">' + $lines[$id] + '</prosody></voice></speak>'
  $synth.SpeakSsml($ssml)
  $synth.SetOutputToNull()
  $seconds = [math]::Round(((Get-Item $file).Length - 44) / 48000, 1)
  "$id  ${seconds}s"
}
$synth.Dispose()
