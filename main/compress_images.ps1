Add-Type -AssemblyName System.Drawing

$assetsPath = "C:\Users\hp\Desktop\webs\masonry-website\assets"
$files = Get-ChildItem -Path $assetsPath -Filter "*.png"

foreach ($file in $files) {
    $img = [System.Drawing.Image]::FromFile($file.FullName)

    # Resize to max 900px wide
    $maxW = 900
    $ratio = [Math]::Min(1, $maxW / $img.Width)
    $newW = [int]($img.Width * $ratio)
    $newH = [int]($img.Height * $ratio)

    $bmp = New-Object System.Drawing.Bitmap($newW, $newH)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($img, 0, 0, $newW, $newH)
    $g.Dispose()
    $img.Dispose()

    # Save as JPEG quality 82
    $jpegPath = $file.FullName -replace "\.png$", ".jpg"
    $encoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
    $params = New-Object System.Drawing.Imaging.EncoderParameters(1)
    $params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]82)
    $bmp.Save($jpegPath, $encoder, $params)
    $bmp.Dispose()

    $origKB = [math]::Round($file.Length / 1KB)
    $newKB  = [math]::Round((Get-Item $jpegPath).Length / 1KB)
    Write-Host ("$($file.Name): ${origKB}KB  -->  ${newKB}KB  [saved as .jpg]")
}

Write-Host "All images compressed successfully!"
