Unicode true
RequestExecutionLevel user
SilentInstall silent
Name "Ритм · С нуля"
OutFile "${OUT}\Ritm\Ritm-Start.exe"
Icon "${OUT}\stage\desktop\ritm.ico"
Section
  SetOutPath "$EXEDIR"
  Exec '"$EXEDIR\Ritm.exe" --clean'
  IfErrors 0 done
  MessageBox MB_ICONSTOP "Распакуйте всю папку с файлом Ritm.exe и повторите попытку."
  done:
SectionEnd
