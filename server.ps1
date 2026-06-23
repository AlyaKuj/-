$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 8080

$mime = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.gif'  = 'image/gif'
  '.webp' = 'image/webp'
  '.ico'  = 'image/x-icon'
  '.woff' = 'font/woff'
  '.woff2'= 'font/woff2'
  '.ttf'  = 'font/ttf'
  '.svg'  = 'image/svg+xml'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:${port}/")
$listener.Start()

while ($listener.IsListening) {
  $context = $listener.GetContext()
  $request = $context.Request
  $response = $context.Response

  try {
    $urlPath = [Uri]::UnescapeDataString($request.Url.AbsolutePath)
    if ($urlPath -eq '/') { $urlPath = '/index.html' }

    $relative = $urlPath.TrimStart('/').Replace('/', [IO.Path]::DirectorySeparatorChar)
    $filePath = [IO.Path]::GetFullPath((Join-Path $root $relative))

    if (-not $filePath.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) {
      $response.StatusCode = 403
      $buffer = [Text.Encoding]::UTF8.GetBytes('Forbidden')
      $response.OutputStream.Write($buffer, 0, $buffer.Length)
      $response.Close()
      continue
    }

    if (-not (Test-Path $filePath -PathType Leaf)) {
      $response.StatusCode = 404
      $buffer = [Text.Encoding]::UTF8.GetBytes('Not found')
      $response.OutputStream.Write($buffer, 0, $buffer.Length)
      $response.Close()
      continue
    }

    $ext = [IO.Path]::GetExtension($filePath).ToLowerInvariant()
    $contentType = $mime[$ext]
    if ($contentType) { $response.ContentType = $contentType }

    $bytes = [IO.File]::ReadAllBytes($filePath)
    $response.StatusCode = 200
    $response.ContentLength64 = $bytes.Length
    $response.OutputStream.Write($bytes, 0, $bytes.Length)
  }
  catch {
    $response.StatusCode = 500
    $buffer = [Text.Encoding]::UTF8.GetBytes('Server error')
    $response.OutputStream.Write($buffer, 0, $buffer.Length)
  }
  finally {
    $response.Close()
  }
}
