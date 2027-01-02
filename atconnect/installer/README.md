# AT-connect Windows x64 installer

The interactive installer in agents/ATConnectSetup64.exe is based on
[MeshAgent 0e6b4f7](https://github.com/Ylianst/MeshAgent/tree/0e6b4f7fea6c88ad1978206550d202a7f33741c5).
ServiceMain.c copyright 2006–2022 Intel Corporation, licensed under the
[Apache License 2.0](../../LICENSE). AT-connect changes the Windows dialog layout
and paints its buttons in buttons.h. The original command handlers are preserved.

[Build 53312756535](https://github.com/semkamaster/AT-Connect/actions/runs/53312756535)
produced MeshService64.exe with SHA256
5C39DD98A92B4C46DCF2A25B00D789FA8454779F504AB36BD7CCCEEF17A12B93.

To refresh the installer run the Windows installer workflow and copy the extracted
MeshService64.exe to agents/ATConnectSetup64.exe. The server signs and personalizes
the download through the Windows agent pipeline. ID 10007 serves interactive
downloads only. The installed agent still identifies as architecture 4.
