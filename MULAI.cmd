@echo off
setlocal EnableExtensions DisableDelayedExpansion
rem Static Site QA Auditor. Open with a normal double click.
set "SSQA_FILE=%~f0"
cd /d "%SystemRoot%\System32" || goto gagal
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -Command "$ErrorActionPreference='Stop';try{$f058=[IO.FileInfo]::new($env:SSQA_FILE);if(-not $f058.Exists -or $f058.Length -gt 65536 -or ($f058.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'file'};$t058=[IO.File]::ReadAllText($f058.FullName,[Text.UTF8Encoding]::new($false,$true));$segments058=[regex]::Split($t058,'(?m)^::SSQA_APP\r?\n');if($segments058.Length -ne 2){throw 'header'};$body058=$segments058[1];$buf058=[IO.MemoryStream]::new([Text.Encoding]::UTF8.GetBytes($body058));try{$hash058=(Get-FileHash -InputStream $buf058 -Algorithm SHA256).Hash}finally{$buf058.Dispose()};if($hash058 -ne '8531e404aa9d4ba8a608c84c0e28b478e9f076c5e8e82d7aba379ed2f861f2c2'){'STOP APLIKASI | tahap=BERKAS | jenis=ISI | baris=0';return};$tok058=$null;$errors058=$null;$ast058=[System.Management.Automation.Language.Parser]::ParseInput($body058,[ref]$tok058,[ref]$errors058);if($errors058.Count){'STOP APLIKASI | tahap=BERKAS | jenis=SINTAKS | baris='+$errors058[0].Extent.StartLineNumber;return};$run058=$ast058.GetScriptBlock(); & $run058}catch{'STOP APLIKASI | tahap=BERKAS | jenis='+$_.Exception.GetType().Name+' | baris=0'}"
if errorlevel 1 goto gagal
goto selesai
:gagal
echo STOP APLIKASI ^| tahap=WINDOWS ^| jenis=PROSES ^| baris=0
:selesai
echo Tekan tombol apa saja untuk menutup jendela ini.
pause >nul
:tutup
endlocal
exit /b 0
::SSQA_APP
& {
  $ErrorActionPreference='Stop'
  $step='LOKASI'
  function Assert-LocalDirectory([string]$Place) {
    if ($Place -notmatch '^[a-z]:\\') { throw 'LOKASI' }
    $part=[IO.DirectoryInfo]::new($Place)
    while ($null -ne $part) {
      if (!$part.Exists -or ($part.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'TAUTAN' }
      $part=$part.Parent
    }
  }
  function New-LocalDirectory([string]$Place) {
    Assert-LocalDirectory ([IO.Path]::GetDirectoryName($Place))
    if (Test-Path -LiteralPath $Place) { throw 'SUDAH_ADA' }
    $null=New-Item -ItemType Directory -Path $Place -ErrorAction Stop
    Assert-LocalDirectory $Place
  }
  function Get-ByteDigest([byte[]]$Bytes) {
    $algo=[Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($algo.ComputeHash($Bytes)).Replace('-','').ToLowerInvariant() }
    finally { $algo.Dispose() }
  }
  function Get-FileDigest([string]$Name) {
    Assert-LocalDirectory ([IO.Path]::GetDirectoryName($Name))
    $item=[IO.FileInfo]::new($Name)
    if (!$item.Exists -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'BERKAS' }
    return (Get-FileHash -LiteralPath $Name -Algorithm SHA256 -ErrorAction Stop).Hash.ToLowerInvariant()
  }
  function Write-FreshFile([string]$Name,[byte[]]$Bytes) {
    Assert-LocalDirectory ([IO.Path]::GetDirectoryName($Name))
    $stream=[IO.File]::Open($Name,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
    try { $stream.Write($Bytes,0,$Bytes.Length) }
    finally { $stream.Dispose() }
    if ((Get-FileDigest $Name) -cne (Get-ByteDigest $Bytes)) { throw 'SIMPAN' }
  }
  # Optional portable runtime. Keep its folder separate from all audit inputs.
  function Test-PortableNode {
    if (![IO.Directory]::Exists($portableDir)) { return $false }
    Assert-LocalDirectory $portableDir
    $items=@([IO.Directory]::GetFileSystemEntries($portableDir))
    if ($items.Length -eq 0) { return $false }
    if ($items.Length -ne 1 -or [IO.Path]::GetFileName($items[0]) -cne 'node.exe' -or ![IO.File]::Exists($portableNode)) { throw 'NODE_PORTABEL' }
    return $true
  }
  function Find-LocalNode {
    if ($env:NODE_OPTIONS -or $env:NODE_PATH) { throw 'KONFIG_NODE' }
    if (Test-PortableNode) {
      if ((Get-FileDigest $portableNode) -cne $nodeSha) { throw 'NODE_26_15_1_X64' }
      return $portableNode
    }
    $bins=@('C:\Program Files\nodejs\node.exe')
    if ($env:LOCALAPPDATA -match '^C:\\Users\\[^\\]+\\AppData\\Local$') {
      $bins+=($env:LOCALAPPDATA+'\Programs\nodejs\node.exe')
    }
    foreach ($bin in $bins) {
      if ([IO.File]::Exists($bin) -and (Get-FileDigest $bin) -ceq $nodeSha) { return $bin }
    }
    throw 'NODE_26_15_1_X64'
  }
  function Show-LocalText([string]$Name) {
    Assert-LocalDirectory ([IO.Path]::GetDirectoryName($Name))
    $editor=[IO.Path]::Combine([Environment]::SystemDirectory,'notepad.exe')
    $show=[Diagnostics.ProcessStartInfo]::new()
    $show.FileName=$editor
    $show.Arguments='"'+$Name+'"'
    $show.WorkingDirectory=[Environment]::SystemDirectory
    $show.UseShellExecute=$false
    $window=[Diagnostics.Process]::Start($show)
    if ($window) { $window.Dispose() }
  }
  $nodeSha='b1ace379282a421fdd144e7b4b6870bec23daba268f8919e3405b307d7c5500e'
  $utf=[Text.UTF8Encoding]::new($false,$true)
  # Checksums are built from the verified, independent application files.
  $pins=@{
    'bin/lokal.mjs'='18afd2274224f4acb9852d80771fd71ec9efe328c57367036a12b0376cafdee9'
    'bin/lokasi.mjs'='48e6e4d8f442566aa019f304481afa8fcd02fd2e825fd9dcb5b04c97d7cfa00d'
    'bin/qa.mjs'='2d817fac4e57ffcf6d34e770acff70e01c75daafedc60423e1d0d05eb7604fa2'
    'masukan/contoh/index.html'='3d10a1a55408b5349728b1d5f90daee5137f7eedb3d9247cfd4df348f83b14fb'
    'package.json'='4a4556ca5e08725e570efb5f4fcc056c59365c022cb77fdf8040abb73b9bbafa'
    'schemas/config.schema.json'='00144d0a86de00c1486b00c498a522abfa42b6ee424a0da6b2203aaf22e1a03d'
    'schemas/report.schema.json'='f16adf921733aa5687f94761f9fa30d0cf7d333fc86fcdf4b55ee06b89a82ad9'
    'src/audit.mjs'='f0a9a69528d363722de83bbd5e30a6f60210ae1074b46e1ff82b85ef6ec39722'
    'src/cli.mjs'='1ea2657c42ca34792236c4a27ff282f04492382896349f54dce3e39b4e155b7d'
    'src/contract.mjs'='adf0ab94a8aadab3b75dd76c32169e51ccd86662d247798b03162be6925ec4fd'
    'src/css.mjs'='44588fae2c35285d1e5d7c727133dbea75c662f6fdd5b90b1aa1161160385e1c'
    'src/html.mjs'='2113cdb189a6dbb90d7d2f417d1bd8ac4f0e73633fc2bb5bbac68cc471bb6e81'
    'src/options.mjs'='c058321182e8adb4cbeb046fc5c1a704d575d0f6091296cf23d8694b8a6ffa9c'
    'src/output.mjs'='2d8bae2e1a60e51a927162846870f3a8273d16271540db153767f2a3e063625b'
    'src/paths.mjs'='823e95ab1bef9a89f59e6816fc3c5761dfe9fb785d88f525f39e5f09539df921'
    'src/policy.mjs'='c41915ff5b6b985fd7fdaaf1c59879b4195affd7f2d144947a52103928ff57dc'
    'src/references.mjs'='004338db36a2e5b95754cd98fba945c090686036b0061c825e0844c7f3305a09'
    'src/rules.mjs'='c5da84c8fdea7d6dfa133f18cd1264cab8b5fd9211e86ee9aeee638ea7c856fd'
    'src/source.mjs'='ca9b44983c84e523fb885304f99e6269789abb7013012ead1f168b8bcd8085b0'
    'src/supervisor.mjs'='dd5eb4ca500961a2fd43d7a4a3cd4e089f5abb0c968207a624ee0cf36335ca79'
    'src/worker.mjs'='31b1def22342d1ff8fe15a95e648f21afb4ea13d67e7025ccaa434a8c0f8b7b0'
  }
  function Confirm-Install {
    Assert-LocalDirectory $work
    Assert-LocalDirectory $reports
    Assert-LocalDirectory $userDir
    $chain=[IO.DirectoryInfo]::new($work)
    $stamp=@()
    while ($null -ne $chain) { $stamp+=$chain.CreationTimeUtc.Ticks; $chain=$chain.Parent }
    if (($stamp -join '/') -cne $chainCode) { throw 'BERUBAH' }
    if ($node -ceq $portableNode -and !(Test-PortableNode)) { throw 'NODE_BERUBAH' }
    if ((Get-FileDigest $node) -cne $nodeSha) { throw 'NODE_BERUBAH' }
    $queue=[Collections.Generic.Queue[string]]::new()
    $queue.Enqueue($work)
    $count=0
    $seen=0
    while ($queue.Count -gt 0) {
      $dir=$queue.Dequeue()
      foreach ($name in [IO.Directory]::GetFileSystemEntries($dir)) {
        $count++
        if ($count -gt 20500) { throw 'SKALA' }
        $attr=[IO.File]::GetAttributes($name)
        if ($attr -band [IO.FileAttributes]::ReparsePoint) { throw 'TAUTAN' }
        $rel=$name.Substring($work.Length+1).Replace('\','/')
        if ($attr -band [IO.FileAttributes]::Directory) {
          if ($rel -cne 'masukan/situs' -and !$rel.StartsWith('masukan/situs/',[StringComparison]::Ordinal)) {
            $found=$false
            foreach ($entry in $pins.Keys) {
              if ($entry.StartsWith($rel+'/',[StringComparison]::Ordinal)) { $found=$true; break }
            }
            if (!$found) { throw 'FOLDER_ASING' }
          }
          $queue.Enqueue($name)
        } elseif (!$rel.StartsWith('masukan/situs/',[StringComparison]::Ordinal)) {
          if (!$pins.ContainsKey($rel) -or (Get-FileDigest $name) -cne $pins[$rel]) { throw 'INTEGRITAS' }
          $seen++
        }
      }
    }
    if ($seen -ne $pins.Count -or $seen -ne 21) { throw 'INTEGRITAS' }
  }
  function Invoke-LocalNode([string]$Options,[string]$Data,[int]$Limit) {
    $si=[Diagnostics.ProcessStartInfo]::new()
    $si.FileName=$node
    $si.Arguments=$Options
    $si.WorkingDirectory=$work
    $si.UseShellExecute=$false
    $si.CreateNoWindow=$true
    $si.RedirectStandardInput=$true
    $si.RedirectStandardOutput=$true
    $si.RedirectStandardError=$true
    $si.StandardOutputEncoding=$utf
    $si.StandardErrorEncoding=$utf
    $si.EnvironmentVariables.Clear()
    foreach ($n in @('SystemRoot','WINDIR','SystemDrive','TEMP','TMP','OS','PROCESSOR_ARCHITECTURE')) {
      $v=[Environment]::GetEnvironmentVariable($n)
      if ($v) { $si.EnvironmentVariables[$n]=$v }
    }
    $pr=[Diagnostics.Process]::new()
    $pr.StartInfo=$si
    $started=$false
    try {
      $started=$pr.Start()
      if (!$started) { throw 'PROSES' }
      $outTask=$pr.StandardOutput.ReadToEndAsync()
      $errTask=$pr.StandardError.ReadToEndAsync()
      if ($Data.Length) {
        $bytes=$utf.GetBytes($Data)
        $write=$pr.StandardInput.BaseStream.WriteAsync($bytes,0,$bytes.Length)
        if (!$write.Wait(75000)) { throw 'STDIN' }
      }
      $pr.StandardInput.Close()
      if (!$pr.WaitForExit($Limit)) { throw 'WAKTU' }
      if (!$outTask.Wait(4000) -or !$errTask.Wait(4000)) { throw 'ALIRAN' }
      if ($outTask.Result.Length -gt 16777216 -or $errTask.Result.Length -gt 2097152) { throw 'UKURAN' }
      return @{rc=$pr.ExitCode;out=$outTask.Result;err=$errTask.Result}
    } finally {
      try { if ($started -and !$pr.HasExited) { $pr.Kill() } }
      finally { $pr.Dispose() }
    }
  }
  function Assert-Reader($Row) {
    if ($Row.rc -ne 0 -or $Row.err) {
      if ($Row.err -cmatch '^(BERUBAH|TAUTAN|PERIKSA_BAHAN|KOSONG|TANPA_HTML|BACA_LOKAL|JENIS_BERKAS|SKALA|NAMA|IZIN|FOLDER|KODE_PROSES|JSON|BUNGKUS|STATUS_ABSEN|STATUS_TIPE|STATUS_JSON|KODE_ABSEN|KODE_JSON|RESULT_OBJEK|STATUS_RESULT|STATUS_LUAR|STATE_JSON|FLAG_COMPLETE|FLAG_GAGAL|GALAT|DAFTAR_TEMUAN|DAFTAR_BERKAS|JUMLAH|KODE_TANPA_TEMUAN|ITEM|PAKET|STDOUT_KOSONG|STDERR_KOSONG|AKSES_DITOLAK|EKSEPSI|TEKS_TANPA_COMPLETE|STATUS_TEKS|KODE_TEKS|HITUNGAN_TEKS|GALAT_JSON|DAFTAR_CONTOH)$') {
        throw $Row.err.Trim()
      }
      throw 'PEMBACA'
    }
  }
  function Show-Folder([string]$Dir) {
    Assert-LocalDirectory $Dir
    $explorer=[IO.Path]::Combine($env:SystemRoot,'explorer.exe')
    $null=[Diagnostics.Process]::Start($explorer,('"'+$Dir+'"'))
  }
  try {
    $base=[IO.Path]::GetDirectoryName($env:SSQA_FILE)
    $work=[IO.Path]::Combine($base,'aplikasi')
    $reports=[IO.Path]::Combine($base,'laporan')
    $portableDir=[IO.Path]::Combine($base,'node-portabel')
    $portableNode=[IO.Path]::Combine($portableDir,'node.exe')
    $userDir=[IO.Path]::Combine($work,'masukan\situs')
    Assert-LocalDirectory $work
    Assert-LocalDirectory $reports
    Assert-LocalDirectory $userDir
    Write-Host ''
    Write-Host '  STATIC SITE QA AUDITOR     /     v0.1.0 RC2     /     LOKAL 058' -ForegroundColor Cyan
    Write-Host ''
    Write-Host '  [1]  Buka folder untuk salinan situs'
    Write-Host '  [2]  Audit salinan situs'
    Write-Host '  [3]  Coba contoh bawaan'
    Write-Host '  [4]  Buka laporan tersimpan'
    Write-Host '  [0]  Tutup'
    Write-Host ''
    Write-Host '  Gunakan hanya salinan build publik yang stabil dan diizinkan.'
    Write-Host '  Hindari data pribadi, kode sumber proyek dan berkas rahasia.'
    Write-Host '  Ringkasan lokal dapat memuat nama berkas dan subfolder.'
    Write-Host ''
    $site=''
    while (!$site) {
      $choice=Read-Host '  Pilih angka, lalu Enter'
      if ($choice -ceq '1') {
        Show-Folder $userDir
        Write-Host '  Setelah salinan siap, kembali ke sini dan pilih 2.'
      } elseif ($choice -ceq '4') { Show-Folder $reports }
      elseif ($choice -ceq '2') { $site='situs' }
      elseif ($choice -ceq '3') { $site='contoh' }
      elseif ($choice -ceq '0' -or $null -eq $choice) { return }
      else { Write-Host '  Pilihan tersedia dari 0 sampai 4.' }
    }
    Write-Host '  Memeriksa berkas dan menjalankan audit. Tunggu hasilnya.' -ForegroundColor Cyan
    $step='VERIFIKASI'
    $node=Find-LocalNode
    $d=[IO.DirectoryInfo]::new($work)
    $t=@()
    while ($null -ne $d) { $t+=$d.CreationTimeUtc.Ticks; $d=$d.Parent }
    $chainCode=$t -join '/'
    Confirm-Install
    $step='MASUKAN'
    $pre=Invoke-LocalNode "--permission --allow-fs-read=. ./bin/lokal.mjs awal $site" '' 75000
    Assert-Reader $pre
    if ($pre.out -cnotmatch '^[a-f0-9]{64}$') { throw 'SIDIK' }
    $before=$pre.out
    Confirm-Install
    $step='AUDIT'
    $cli=Invoke-LocalNode "--permission --allow-fs-read=. --allow-child-process ./bin/qa.mjs ./masukan/$site --stable-input --json" '' 90000
    Confirm-Install
    if ($cli.rc -notin @(0,1)) {
      foreach ($tag in @('ERR_ACCESS_DENIED','INPUT_PATH','OUTPUT_PATH','FILE_TYPE','ERR_MODULE_NOT_FOUND','SyntaxError','ERR_INVALID_ARG_VALUE')) {
        if ($cli.err.Contains($tag) -or $cli.out.Contains($tag)) { throw $tag }
      }
      throw ('KELUAR_'+[string]$cli.rc)
    }
    if ([string]::IsNullOrWhiteSpace($cli.out)) { throw 'STDOUT_KOSONG' }
    $warn=if ($cli.err.Contains('[PERM0002]')) { 'YA' } else { 'TIDAK' }
    $step='LAPORAN'
    # ASCII NUL cannot appear literally in JSON. Pass both streams only as data.
    $packet=$cli.out+[char]0+$cli.err
    $post=Invoke-LocalNode "--permission --allow-fs-read=. ./bin/lokal.mjs akhir $site $before $($cli.rc)" $packet 75000
    $result=$null
    if ($post.out) {
      try { $result=ConvertFrom-Json -InputObject $post.out -ErrorAction Stop }
      catch { $result=$null }
    }
    Assert-Reader $post
    if ($null -eq $result -or $null -eq $result.rc -or $null -eq $result.findingsTotal -or $result.rc -ne $cli.rc -or !$result.body -or [int]$result.files -le 0 -or [int]$result.findingsTotal -lt 0) { throw 'DATA_PEMBACA' }
    $step='INTEGRITAS'
    Confirm-Install
    $step='SIMPAN'
    $date=Get-Date -Format 'yyyyMMdd-HHmmss-fff'
    $leaf=($site+'-'+$date+'-'+[guid]::NewGuid().ToString('N').Substring(0,6))
    $dest=[IO.Path]::Combine($reports,$leaf)
    New-LocalDirectory $dest
    $json=[IO.Path]::Combine($dest,'audit.json')
    $txt=[IO.Path]::Combine($dest,'ringkasan.txt')
    Write-FreshFile $json ($utf.GetBytes($cli.out))
    $tagRC2='PAKET RC2'
    if ($site -ceq 'contoh') {
      if ($cli.rc -eq 0 -and $result.files -eq 1 -and $result.findingsTotal -eq 0) { $tagRC2='CONTOH RC2 LULUS' }
      else { $tagRC2='CONTOH RC2 PERIKSA' }
    }
    $tagRC2+=' | Node.js 26.15.1 x64'
    $outText=$result.body+[Environment]::NewLine+$tagRC2+[Environment]::NewLine
    if ($warn -ceq 'YA') { $outText+=([Environment]::NewLine+'Node PERM0002 | Auditor memakai proses anak. Gunakan kode tepercaya.'+[Environment]::NewLine) }
    Write-FreshFile $txt ($utf.GetBytes($outText))
    Write-Host $tagRC2 -ForegroundColor Cyan
    Write-Host ''
    Write-Host "  Audit selesai   |   $($result.files) berkas   |   $($result.findingsTotal) temuan" -ForegroundColor Green
    Write-Host "  Hasil ada di laporan\$leaf"
    if ($warn -ceq 'YA') { Write-Host '  PERM0002 dari Node berkaitan dengan izin proses anak.' -ForegroundColor Yellow }
    $step='BUKA'
    Show-LocalText $txt
  } catch {
    $why=$_.Exception.GetType().Name
    if ($_.Exception.Message -cmatch '^(?:[A-Z][A-Z0-9_]{1,40}|SyntaxError)$') { $why=$_.Exception.Message }
    "STOP APLIKASI | tahap=$step | jenis=$why | baris=$($_.InvocationInfo.ScriptLineNumber)"
    if ($why -in @('KOSONG','TANPA_HTML')) { Write-Host '  Pilih 1 dan letakkan salinan situs berisi HTML di folder yang terbuka.' }
    elseif ($why -eq 'PERIKSA_BAHAN') { Write-Host '  Periksa isi salinan situs. Lihat PETUNJUK.txt untuk jenis masukan.' }
    elseif ($why -eq 'NODE_26_15_1_X64') { Write-Host '  RC2 memerlukan node.exe resmi 26.15.1 x64. Lihat PETUNJUK.txt, bagian NODE.JS.' }
    elseif ($why -eq 'NODE_PORTABEL') { Write-Host '  Gunakan folder node-portabel yang kosong atau hanya berisi node.exe resmi.' }
    else { Write-Host '  Pertahankan berkas dan pengaturan Windows. Salin hanya baris STOP.' }
  }
}
