$htmlFiles = Get-ChildItem -Path "C:\Users\hp\Desktop\webs\masonry-website" -Filter "*.html"

foreach ($file in $htmlFiles) {
    $content = Get-Content $file.FullName -Raw
    $updated = $content -replace 'assets/([a-z_]+)\.png', 'assets/$1.jpg'
    if ($content -ne $updated) {
        Set-Content $file.FullName $updated -NoNewline
        Write-Host ("Updated: " + $file.Name)
    } else {
        Write-Host ("No change: " + $file.Name)
    }
}

Write-Host "All HTML files processed!"
