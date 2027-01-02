static BOOL AtDrawAction(const DRAWITEMSTRUCT *item)
{
    if (!item || item->CtlType != ODT_BUTTON) return FALSE;
    BOOL primary = item->CtlID == IDC_INSTALLBUTTON;
    BOOL secondary = item->CtlID == IDC_CONNECTBUTTON;
    BOOL disabled = (item->itemState & ODS_DISABLED) != 0;
    BOOL down = (item->itemState & ODS_SELECTED) != 0;
    HDC dc = item->hDC;
    RECT rect = item->rcItem;
    int saved = SaveDC(dc);
    if (!saved) return FALSE;
    int radius = (rect.bottom - rect.top) / 3;
    COLORREF fill = primary ? RGB(180,49,49) : secondary ? RGB(54,65,77) : RGB(44,48,55);
    COLORREF edge = primary ? RGB(197,64,64) : RGB(99,111,126);
    if (down) fill = primary ? RGB(143,34,34) : RGB(29,34,41);
    if (disabled) fill = edge = RGB(57,61,68);
    SelectObject(dc, GetStockObject(DC_BRUSH));
    SelectObject(dc, GetStockObject(DC_PEN));
    SetDCBrushColor(dc, gBKCOLOR);
    FillRect(dc, &rect, (HBRUSH)GetStockObject(DC_BRUSH));
    SetDCBrushColor(dc, fill);
    SetDCPenColor(dc, (item->itemState & ODS_FOCUS) ? RGB(245,178,166) : edge);
    RoundRect(dc, rect.left, rect.top, rect.right, rect.bottom, radius, radius);
    WCHAR label[256] = { 0 };
    GetWindowTextW(item->hwndItem, label, ARRAYSIZE(label));
    HFONT font = (HFONT)SendMessageW(item->hwndItem, WM_GETFONT, 0, 0);
    if (font) SelectObject(dc, font);
    SetBkMode(dc, TRANSPARENT);
    SetTextColor(dc, disabled ? RGB(167,174,184) : RGB(250,250,251));
    if (down) OffsetRect(&rect, 0, 1);
    DrawTextW(dc, label, -1, &rect, DT_CENTER | DT_VCENTER | DT_SINGLELINE | DT_END_ELLIPSIS | DT_NOPREFIX);
    RestoreDC(dc, saved);
    return TRUE;
}
