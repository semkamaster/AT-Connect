'use strict';
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(process.argv[2], 'meshservice');
function update(file, pairs) {
  const target = path.join(dir, file);
  const encoding = file.endsWith('.rc.in') ? 'utf16le' : 'latin1';
  let source = fs.readFileSync(target, encoding).replace(/\r?\n/g, '\r\n');
  if (pairs.every(([, after]) => source.includes(after))) return;
  for (const [before, after] of pairs) {
    if (!source.includes(before)) throw new Error('Missing installer source fragment: ' + before);
    source = source.replace(before, after);
  }
  fs.writeFileSync(target, source, encoding);
}
fs.copyFileSync(path.join(__dirname, 'buttons.h'), path.join(dir, 'buttons.h'));
update('ServiceMain.c', [
  ['INT_PTR CALLBACK DialogHandler(HWND hDlg, UINT message, WPARAM wParam, LPARAM lParam)\r\n{', '#include "buttons.h"\r\nINT_PTR CALLBACK DialogHandler(HWND hDlg, UINT message, WPARAM wParam, LPARAM lParam)\r\n{'],
  ['case WM_CTLCOLORDLG: {', 'case WM_DRAWITEM: return AtDrawAction((const DRAWITEMSTRUCT *)lParam);\r\n\tcase WM_CTLCOLORDLG: {']
]);
update('MeshService.rc.in', [
  ['IDD_INSTALLDIALOG DIALOGEX 0, 100, 308, 153', 'IDD_INSTALLDIALOG DIALOGEX 0, 100, 324, 167'],
  ['CAPTION "MeshCentral Agent"\r\nFONT 8, "MS Shell Dlg"', 'CAPTION "MeshCentral Agent"\r\nFONT 9, "Segoe UI"'],
  ['IDC_IMAGE,"Static",SS_BITMAP | SS_CENTERIMAGE | SS_REALSIZEIMAGE | WS_TABSTOP,194,8','IDC_IMAGE,"Static",SS_BITMAP | SS_CENTERIMAGE | SS_REALSIZEIMAGE | WS_TABSTOP,207,8'],
  ['IDC_STATIC_LINE,7,128,294,1','IDC_STATIC_LINE,10,131,304,1,NOT WS_VISIBLE'],
  ['IDCLOSE,251,132,50,14','IDCLOSE,248,136,66,21,BS_OWNERDRAW'],
  ['IDC_INSTALLBUTTON,7,132,65,14','IDC_INSTALLBUTTON,10,136,74,21,BS_OWNERDRAW'],
  ['IDC_UNINSTALLBUTTON,75,132,65,14','IDC_UNINSTALLBUTTON,89,136,74,21,BS_OWNERDRAW'],
  ['IDC_CONNECTBUTTON,143,132,65,14','IDC_CONNECTBUTTON,168,136,74,21,BS_OWNERDRAW'],
  ['IDC_DETAILSBUTTON,7,111,97,14','IDC_DETAILSBUTTON,10,108,130,20,BS_OWNERDRAW']
]);
