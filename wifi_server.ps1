$ErrorActionPreference = 'Continue'
$htmlPath = Join-Path $PSScriptRoot '세계수 탐험 3D.html'
if (-not (Test-Path $htmlPath)) {
  Write-Output "ERROR: Game file not found: $htmlPath"
  exit 1
}

$htmlBytes = [System.IO.File]::ReadAllBytes($htmlPath)

# Find local Wi-Fi / LAN IPv4 addresses
$ips = @()
try {
  $ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object {
      $_.IPAddress -notlike '127.*' -and
      $_.IPAddress -notlike '169.254.*' -and
      $_.InterfaceAlias -notmatch 'vEthernet|WSL|Loopback|VirtualBox|VMware'
    } |
    Sort-Object {
      if ($_.InterfaceAlias -match 'Wi-Fi|WiFi|WLAN|무선') { 0 }
      elseif ($_.IPAddress -like '192.168.*') { 1 }
      else { 2 }
    } |
    Select-Object -ExpandProperty IPAddress -Unique
} catch {}

if (-not $ips -or $ips.Count -eq 0) {
  try {
    $ips = [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) |
      Where-Object { $_.AddressFamily -eq 'InterNetwork' -and $_.IPAddressToString -notlike '127.*' } |
      Select-Object -ExpandProperty IPAddressToString -Unique
  } catch {}
}

$listener = $null
$port = 8080
foreach ($tryPort in @(8080, 8081, 8088, 8888, 9090)) {
  try {
    $tl = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $tryPort)
    $tl.Start()
    $listener = $tl
    $port = $tryPort
    break
  } catch {}
}

if (-not $listener) {
  Write-Output "ERROR: Could not bind any port."
  exit 1
}

Write-Output "SERVER_READY_PORT=$port"
foreach ($ip in $ips) {
  Write-Output "WIFI_URL=http://${ip}:${port}"
}
Write-Output "LOCAL_URL=http://localhost:${port}"
[Console]::Out.Flush()

$utf8 = [System.Text.Encoding]::UTF8

while ($true) {
  try {
    $client = $listener.AcceptTcpClient()
    $client.ReceiveTimeout = 4000
    $client.SendTimeout = 10000
    try {
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $reqLine = $reader.ReadLine()
      if ($reqLine) {
        # Drain remaining HTTP headers
        while ($true) {
          $line = $reader.ReadLine()
          if ([string]::IsNullOrEmpty($line)) { break }
        }
        $parts = $reqLine.Split(' ')
        $method = if ($parts.Length -ge 1) { $parts[0] } else { 'GET' }
        $reqPath = if ($parts.Length -ge 2) { $parts[1] } else { '/' }

        if ($reqPath -eq '/favicon.ico') {
          $hdr = "HTTP/1.1 204 No Content`r`nConnection: close`r`n`r`n"
          $hdrBytes = $utf8.GetBytes($hdr)
          $stream.Write($hdrBytes, 0, $hdrBytes.Length)
        } else {
          # Reload if file updated while server is running
          $body = [System.IO.File]::ReadAllBytes($htmlPath)
          $disp = if ($reqPath -like '/download*') { "Content-Disposition: attachment; filename=`"saegyesu-3d.html`"`r`n" } else { '' }
          $hdr = "HTTP/1.1 200 OK`r`n" +
                 "Content-Type: text/html; charset=utf-8`r`n" +
                 $disp +
                 "Content-Length: $($body.Length)`r`n" +
                 "Cache-Control: no-cache`r`n" +
                 "Connection: close`r`n`r`n"
          $hdrBytes = $utf8.GetBytes($hdr)
          $stream.Write($hdrBytes, 0, $hdrBytes.Length)
          if ($method -ne 'HEAD') {
            $stream.Write($body, 0, $body.Length)
          }
        }
        $stream.Flush()
      }
    } catch {} finally {
      try { $client.Close() } catch {}
    }
  } catch {
    Start-Sleep -Milliseconds 100
  }
}
