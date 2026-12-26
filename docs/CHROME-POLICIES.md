# Chrome policies

For IT. Every Chrome policy 21Board relies on, in one place. 21Board works with none of them set. Each one saves
teachers a prompt or keeps a feature on.

Set them in the Google Admin console. If 21Board lives at another address, use it in place of
`https://boardapp.ccsd21.org`. [PRIVACY.md](PRIVACY.md) lists the sites 21Board contacts.

## Teacher devices

| Policy | Set it to | What it does |
| --- | --- | --- |
| `WebAppInstallForceList` | `https://boardapp.ccsd21.org/` | Installs 21Board. An installed board keeps its storage and its Board Sync folder across restarts. |
| `WebAppInstallForceList`, optional | `https://boardapp.ccsd21.org/widgets/timer/app/`, and the same for `weather`, `calculator`, and `name-picker` | Installs the 21Board apps. |
| `ClipboardAllowedForUrls` | `https://boardapp.ccsd21.org` | *Paste link* in a Player reads the clipboard without asking. Ctrl+V never asks. |
| `WindowManagementAllowedForUrls` | `https://boardapp.ccsd21.org` | The installed app opens maximized without asking. |
| `DefaultWindowManagementSetting` and `WindowManagementBlockedForUrls` | Leave unset | Blocked, the window still fills the screen. |
| `DriveDisabled` | Leave unset | Board Sync keeps its folder in Google Drive. |
| `DefaultFileSystemReadGuardSetting` and `DefaultFileSystemWriteGuardSetting` | Anything but *Block* | Board Sync needs them. So does a Player, to open a file again after a restart. Or list the site in `FileSystemReadAskForUrls` and `FileSystemWriteAskForUrls`. |
| `VideoCaptureAllowedUrls` | `https://boardapp.ccsd21.org` and `https://doccamapp.ccsd21.org` | 21DocCam uses the camera without asking, in its window and on its own. |
| `CookiesAllowedForUrls` | `https://[*.]google.com,https://boardapp.ccsd21.org` | Only when `BlockThirdPartyCookies` is on. Private Drive files, Slides, and Docs then show in a Player. |
| `ExtensionInstallForcelist`, optional | The 21Board Helper's ID and `https://boardapp.ccsd21.org/helper/update.xml` | Mini Browser opens websites that refuse a window. [Its README](../helper/README.md#for-it) has the steps, its settings, and what each permission is for. |
| `AudioCaptureAllowedUrls` | `https://boardapp.ccsd21.org` | The Noise Meter hears the room without asking. It's in Developer mode for now. |

No policy grants the Board Sync folder ahead of time. Each teacher taps *Allow* once on each device.

## Smartboards

The same as teacher devices, plus:

- **Stay awake.** Leave `AllowScreenWakeLocks` unset. Stay awake keeps the screen on with a screen wake lock.
- **A room account.** Share the teacher's 21Board folder with the account the smartboard signs in with, or use a
  shared drive.
- **Optional.** Mark the folder *Available offline* in Google Drive.

## Kiosks

Devices › Chrome › Apps & extensions › **Kiosks**, then **Add by URL** with `https://boardapp.ccsd21.org/?kiosk=yes`.
README.md's [Kiosk mode](../README.md#kiosk-mode) has the steps.

| Policy or setting | Set it to | What it does |
| --- | --- | --- |
| Auto-launch app | 21Board, optional | Starts 21Board when the device starts. |
| Device settings › User data | Anything but *Erase all local user data* | The kiosk keeps its boards between sessions. |
| `KioskWebAppOfflineEnabled` | Leave unset, or on | The kiosk opens offline. |
| `KioskTroubleshootingToolsEnabled` | Off | No developer tools window can keep the session going after Quit. |
| `NewWindowsInKioskAllowed` | Off | A kiosk shows one window. |
| `ExternalStorageDisabled` and `DownloadRestrictions` | Not blocked | Import, Export, and a Player's *Select file…* use USB drives and the kiosk's files. |
| `VideoCaptureAllowedUrls` | As for teacher devices, in the kiosk's organizational unit | 21DocCam works in the kiosk. |

## Labs build

Board in Chrome and Live sync run only on the labs build. README.md's [Board in Chrome](../README.md#board-in-chrome-experiment)
and [Live sync](../README.md#live-sync) have the steps for IT.

| Policy or setting | Set it to | What it does |
| --- | --- | --- |
| `ExtensionInstallForcelist` | The 21Board Helper, from its own update URL | Board in Chrome keeps the board in Chrome Sync. |
| Chrome Sync | On, with Extensions not in `SyncTypesListDisabled` | The Helper's copy reaches the teacher's other Chromebooks. |
| `WebRtcLocalIpsAllowedUrls` | `https://boardapp.ccsd21.org` | Only where mDNS doesn't cross from staff Wi-Fi to the panels' network. Live sync then connects. |
| `WebRtcUdpPortRange` | A range the school's firewall allows | Live sync's UDP between two devices on different networks. |

## Not Chrome policies

- **Web filter.** Allow the sites in [PRIVACY.md](PRIVACY.md#sites-21board-contacts), and what YouTube, Vimeo, and
  Google Drive need for their own players. Weather needs all five of its sites.
- **Headers.** README.md's [District apps](../README.md#district-apps) has the framing and CSP headers each page needs.
  A host that sends `Permissions-Policy` must allow `microphone=(self)` for the Noise Meter.
- **keys.json.** The Google Calendar key lives on the host. See [Calendar](../README.md#calendar).
- **21Timer.** The old timerapp.ccsd21.org gets a 301 redirect to the new 21Timer. See
  [21Board apps](../README.md#21board-apps).

## Rollout

Set these on one school's organizational unit first. After a week of use, set them for the rest.
