Unicode true
RequestExecutionLevel user
!include "MUI2.nsh"
Name "Ритм"
OutFile "${OUT}\Ritm-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\RitmPlanner"
SetCompressor /SOLID lzma
SetCompressorDictSize 32
!define MUI_ICON "${OUT}\stage\desktop\ritm.ico"
!define MUI_UNICON "${OUT}\stage\desktop\ritm.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Ритм · Планер для Windows"
!define MUI_WELCOMEPAGE_TEXT "Приложение работает без интернета. Оно использует записи локальной версии сайта.$\r$\n$\r$\nЗакройте предыдущую версию приложения перед установкой. Ваши задачи и настройки сохранятся.$\r$\n$\r$\nПапка установки$\r$\n$INSTDIR"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Ritm.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Открыть Ритм"
!define MUI_FINISHPAGE_SHOWREADME ""
!define MUI_FINISHPAGE_SHOWREADME_TEXT "Добавить ярлык на рабочий стол"
!define MUI_FINISHPAGE_SHOWREADME_FUNCTION AddShortcut
!insertmacro MUI_PAGE_FINISH
!define MUI_UNCONFIRMPAGE_TEXT_TOP "Приложение и его ярлыки будут удалены. Задачи, заметки и настройки останутся на компьютере."
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\RitmPlanner"
Function AddShortcut
  CreateShortCut "$DESKTOP\Ритм.lnk" "$INSTDIR\Ritm.exe"
FunctionEnd
Section
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "${OUT}\Ritm\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\Ритм"
  CreateShortCut "$SMPROGRAMS\Ритм\Ритм.lnk" "$INSTDIR\Ritm.exe"
  CreateShortCut "$SMPROGRAMS\Ритм\Ритм с нуля.lnk" "$INSTDIR\Ritm.exe" "--clean"
  WriteRegStr HKCU "${KEY}" "DisplayName" "Ритм · Планер"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "1.0.0"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\Ritm.exe"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  SetShellVarContext current
  !include "${OUT}\uninstall-files.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR\resources"
  RMDir "$INSTDIR\locales"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\Ритм.lnk"
  Delete "$SMPROGRAMS\Ритм\Ритм.lnk"
  Delete "$SMPROGRAMS\Ритм\Ритм с нуля.lnk"
  RMDir "$SMPROGRAMS\Ритм"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
