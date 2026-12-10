export const supportedLocales = ['ko', 'en'];
export const languagePreferences = ['system', ...supportedLocales];
export const fallbackLocale = 'en';
export const defaultLanguagePreference = 'system';

const localeFormatTags = {
  ko: 'ko-KR',
  en: 'en-US'
};

const dictionaries = {
  ko: {
    'app.title': 'Winget GUI',
    'status.running': '진행 중',
    'status.success': '완료',
    'status.failed': '실패',
    'status.idle': '대기',
    'status.needsAttention': 'ID 확인',
    'status.idResolutionDetail': 'winget 출력에서 패키지 ID가 잘렸고 전체 ID를 자동 확인하지 못했습니다. 새로고침 후 다시 시도하거나 winget search로 ID를 확인하세요: {id}',
    'failure.kind.installer': '설치 오류',
    'failure.kind.installer-busy': '설치 충돌',
    'failure.kind.install-tech': '재설치 필요',
    'failure.kind.requires-admin': '관리자 권한 필요',
    'failure.kind.user-scope': '사용자 범위',
    'failure.kind.not-found': 'ID 오류',
    'failure.kind.not-applicable': '적용 불가',
    'failure.kind.hash': '해시 오류',
    'failure.kind.id-resolution': 'ID 확인',
    'failure.kind.uninstall': '삭제 실패',
    'failure.kind.reinstall': '재설치 실패',
    'failure.kind.force-install': '강제 설치 실패',
    'failure.kind.generic': '업데이트 실패',
    'failure.advice.installer': '기존 앱이 실행 중이거나 제거 단계에서 관리자 권한/대화형 확인이 필요할 수 있습니다. 관련 앱을 종료하고 무인 설치를 끄거나 관리자 권한으로 다시 시도하세요.',
    'failure.advice.installer-busy': '다른 설치(Windows Installer)가 진행 중이어서 실패했습니다(오류 1618). Windows 업데이트나 직전 패키지의 설치 마무리가 끝나기를 기다린 뒤 이 항목만 다시 시도하세요.',
    'failure.advice.install-tech': '새 버전의 설치 방식이 현재 설치된 버전과 달라 제자리 업그레이드가 불가능합니다(예: Edge, Oh My Posh). 재시도해도 같은 결과이니, 해당 앱을 제거한 뒤 최신 버전을 새로 설치하거나 앱 자체 업데이트 기능을 사용하세요.',
    'failure.advice.requires-admin': '기존 버전을 제거하려면 관리자 권한이 필요합니다. 앱을 관리자 권한으로 재시작한 뒤 실패 항목을 다시 실행하세요.',
    'failure.advice.user-scope': '현재 사용자 범위로 설치된 패키지라 관리자 권한으로 실행 중인 이 앱에서는 winget이 변경을 거부합니다. 재시도해도 같은 결과이니, 관리자가 아닌 터미널에서 winget upgrade --id {id} -e 를 실행하세요. 앞으로 이 앱에서 관리하려면 제거한 뒤 winget install --id {id} -e --scope machine 으로 다시 설치하세요.',
    'failure.advice.not-found': '목록의 패키지 ID와 설치된 패키지가 맞지 않습니다. 새로고침으로 ID를 다시 확인한 뒤 재시도하세요.',
    'failure.advice.not-applicable': 'winget 원본에는 새 버전이 있지만 현재 시스템 조건에는 맞지 않습니다. 아키텍처, 설치 범위, 고정 상태를 확인하세요.',
    'failure.advice.hash': '다운로드한 설치 파일의 해시가 winget 매니페스트와 다릅니다. 보통 원본 갱신 지연이 원인이니 잠시 후 다시 시도하세요. 원본을 신뢰한다면 옵션의 "해시 검증 무시"를 켜고 재시도할 수 있습니다(무결성 검증을 건너뜁니다).',
    'failure.advice.id-resolution': '패키지 ID가 잘린 상태라 안전하게 실행하지 않았습니다. 새로고침하거나 원본 ID를 확인하세요.',
    'failure.advice.uninstall': '관련 앱을 종료한 뒤 다시 시도하세요. 계속 실패하면 관리자 권한으로 재시작하거나 무인 설치 옵션을 끄고 삭제하세요.',
    'failure.advice.reinstall-uninstall': '제거 단계에서 실패해 설치는 시도하지 않았습니다(기존 앱은 그대로 남아 있음). 관련 앱을 종료한 뒤 다시 시도하고, 계속 실패하면 관리자 권한으로 재시작하세요.',
    'failure.advice.force-install': '강제 설치도 실패했습니다. 관련 앱을 종료하고 관리자 권한으로 다시 시도하거나, 로그의 설치 관리자 오류를 확인하세요.',
    'failure.advice.reinstall-precheck': '설치 파일 사전 검증(다운로드)에 실패해 제거하지 않았습니다(기존 앱은 그대로 남아 있음). 네트워크 상태를 확인한 뒤 다시 시도하세요.',
    'failure.advice.reinstall-precheck-hash': '설치 파일 해시가 winget 매니페스트와 달라 제거하지 않았습니다(기존 앱은 그대로 남아 있음). 보통 배포처가 같은 주소의 파일을 먼저 바꾼 경우이니 매니페스트가 갱신된 뒤 다시 시도하세요.',
    'failure.advice.reinstall-install': '제거 후 설치 단계에서 실패해 앱이 제거된 상태일 수 있습니다. 재설치를 다시 실행해 최신 버전 설치를 완료하세요.',
    'failure.advice.generic': '로그의 마지막 오류를 확인하고 같은 항목만 다시 시도하세요.',
    'failure.summary.installer': '설치 오류 {count}',
    'failure.summary.installer-busy': '설치 충돌 {count}',
    'failure.summary.install-tech': '재설치 필요 {count}',
    'failure.summary.requires-admin': '관리자 권한 {count}',
    'failure.summary.user-scope': '사용자 범위 {count}',
    'failure.summary.not-found': 'ID 오류 {count}',
    'failure.summary.not-applicable': '적용 불가 {count}',
    'failure.summary.hash': '해시 오류 {count}',
    'failure.summary.id-resolution': 'ID 확인 {count}',
    'failure.summary.uninstall': '삭제 {count}',
    'failure.summary.reinstall': '재설치 실패 {count}',
    'failure.summary.force-install': '강제 설치 실패 {count}',
    'failure.summary.generic': '기타 {count}',
    'language.title': '표시 언어',
    'language.system': '시스템 언어',
    'language.ko': '한국어',
    'language.en': 'English',
    'tooltips.silent': '설치 또는 삭제 프로그램이 지원하면 확인 창 없이 조용히 처리합니다.',
    'tooltips.includeUnknown': '현재 버전을 알 수 없는 패키지도 목록과 업데이트 대상에 포함합니다.',
    'tooltips.includePinned': 'winget에서 고정된 항목도 차단되지 않는 경우 목록에 포함합니다.',
    'tooltips.ignoreHash': '설치 파일 해시가 매니페스트와 달라도 설치를 강행합니다(--ignore-security-hash). 무결성 검증을 건너뛰므로 신뢰할 수 있는 원본에만 사용하세요. winget 전역 설정 InstallerHashOverride를 켭니다.',
    'tooltips.force': '업데이트할 때 보안과 무관한 winget 검사를 건너뜁니다(--force). 재설치의 설치 단계에도 적용됩니다.',
    'tooltips.restartAsAdmin': 'UAC 확인 후 Winget GUI를 관리자 권한으로 다시 시작합니다.',
    'tooltips.reinstall': '설치 기술이 바뀌어 제자리 업그레이드가 불가능한 앱을 제거한 뒤 최신 버전을 새로 설치합니다.',
    'tooltips.forceInstall': 'winget이 설치된 패키지를 찾지 못해 업데이트가 실패한 앱을 같은 원본에서 최신 버전으로 강제 설치합니다(winget install --force). 실행 전에 확인을 받습니다.',
    'aria.selectAllVisible': '표시된 항목 모두 선택',
    'aria.windowControls': '창 제어',
    'aria.minimize': '최소화',
    'aria.restore': '이전 크기로',
    'aria.maximize': '최대화',
    'aria.close': '닫기',
    'aria.updateSummary': '업데이트 요약',
    'aria.updateOptions': '업데이트 옵션',
    'aria.listTools': '목록 도구',
    'aria.updateList': 'winget 업데이트 목록',
    'aria.logs': '로그',
    'aria.selectPackage': '{name} 선택',
    'native.title': 'PC용 앱으로 실행하세요',
    'native.body': '브라우저 화면에서는 winget에 접근하지 않습니다.',
    'progress.updating': '선택한 패키지를 순차 업데이트하는 중',
    'progress.current': '{position}/{total} · {name}',
    'progress.preparing': '다음 작업을 준비하는 중',
    'progress.completed': '전체 {total}개 중 {completed}개 처리 완료 (성공·실패 포함)',
    'progress.queue': '전체 패키지 처리 진행률',
    'progress.ready': '업데이트할 패키지를 선택하세요',
    'progress.action.upgrade': '업데이트 중',
    'progress.action.uninstall': '삭제 중',
    'progress.action.reinstall': '재설치 중',
    'progress.action.force-install': '강제 설치 중',
    'progress.count': '{completed}/{total}개 처리',
    'progress.uninstalling': '선택한 앱을 순차 삭제하는 중',
    'progress.reinstalling': '대상 앱을 제거 후 최신 버전으로 재설치하는 중',
    'progress.forceInstalling': '대상 앱을 최신 버전으로 강제 설치하는 중',
    'progress.syncing': 'winget 목록을 동기화하는 중',
    'progress.elevating': '관리자 권한을 요청하는 중',
    'logs.fetchList': 'winget upgrade 목록 조회',
    'logs.listExitCode': '목록 조회 종료 코드: {code}',
    'logs.noUpdates': '업데이트 가능한 항목이 없습니다.',
    'logs.wingetMissing': 'winget 실행 파일을 찾을 수 없습니다. 앱 설치 관리자(App Installer)를 설치하세요.',
    'logs.countMismatch': '개수 확인 필요: winget {wingetCount}개, 표 표시 {displayedCount}개',
    'logs.unknownVersions': '버전 미확인 {count}개: 옵션을 켜고 새로고침하면 포함됩니다.',
    'logs.optionsChanged': '목록 표시 옵션이 바뀌었습니다. 다시 조회합니다.',
    'logs.updateStart': '선택 업데이트 시작: {count}개',
    'logs.updateComplete': '선택 업데이트 완료',
    'logs.uninstallStart': '선택 삭제 시작: {count}개',
    'logs.uninstallComplete': '선택 삭제 완료',
    'logs.reinstallStart': '재설치 시작: {count}개',
    'logs.reinstallComplete': '재설치 완료',
    'logs.forceInstallStart': '강제 설치 시작: {count}개',
    'logs.forceInstallComplete': '강제 설치 완료',
    'logs.reinstallExcluded': '자체 업데이트 방식 앱은 재설치 대상에서 제외: {name}',
    'logs.cancelRequested': '진행 중인 업데이트 취소 요청',
    'logs.elevationRequested': '관리자 권한으로 앱 재시작 요청',
    'logs.elevationFailed': '관리자 권한 재시작 실패: {message}',
    'logs.alreadyElevated': '이미 관리자 권한으로 실행 중입니다.',
    'logs.empty': '아직 로그가 없습니다.',
    'alerts.countMismatch': 'winget은 {wingetCount}개라고 보고했지만 표에는 {displayedCount}개가 표시됐습니다.',
    'alerts.unknownHidden': '버전 미확인 {count}개는 숨겨질 수 있습니다.',
    'alerts.cachedList': '{time} 기준 이전 목록 · 최신 목록 확인 중',
    'alerts.failureSummary': '실패 {count}개: {summary}',
    'sidebar.kicker': 'winget upgrade',
    'sidebar.title': '업데이트',
    'summary.wingetCount': 'winget 기준',
    'summary.displayed': '표시됨',
    'summary.selected': '선택됨',
    'summary.pending': '대기',
    'summary.completed': '완료',
    'summary.failed': '실패',
    'summary.unknownVersion': '버전 미확인',
    'summary.lastLoaded': '마지막 조회',
    'options.title': '업데이트 옵션',
    'options.silent': '무인 설치',
    'options.includeUnknown': '버전 미확인 포함',
    'options.includePinned': '고정 항목 포함',
    'options.ignoreHash': '해시 검증 무시',
    'options.force': '강제 설치',
    'workspace.title': '패키지 업데이트',
    'workspace.subtitle': 'winget 기준 {wingetCount}개 중 {displayedCount}개 표시',
    'actions.cancel': '취소',
    'actions.refresh': '새로고침',
    'actions.updateSelected': '선택 업데이트',
    'actions.retryFailed': '실패 재시도',
    'actions.retryFailedUninstall': '삭제 재시도',
    'actions.reinstall': '재설치',
    'actions.confirmReinstall': '{count}개 재설치',
    'actions.forceInstall': '강제 설치',
    'actions.confirmForceInstall': '{count}개 강제 설치',
    'actions.uninstallSelected': '선택 삭제',
    'actions.confirmUninstall': '{count}개 삭제',
    'actions.keep': '유지',
    'actions.restartAsAdmin': '관리자 재시작',
    'actions.elevating': '권한 요청 중',
    'actions.clear': '지우기',
    'command.searchPlaceholder': '검색',
    'command.visibleCount': '{visibleCount}/{totalCount} 표시',
    'table.select': '선택',
    'table.app': '앱',
    'table.packageId': '패키지 ID',
    'table.resolvedIdTitle': 'winget 출력의 잘린 ID {originalId}를 전체 ID {id}로 보강했습니다.',
    'table.current': '현재',
    'table.update': '업데이트',
    'table.source': '원본',
    'table.status': '상태',
    'uninstall.kicker': '되돌릴 수 없는 작업',
    'uninstall.title': '선택한 앱 {count}개를 삭제할까요?',
    'uninstall.description': 'winget이 각 앱의 제거 프로그램을 실행합니다. 완료된 앱은 이 목록에서 사라집니다.',
    'uninstall.warning': '앱의 로컬 데이터와 설정도 함께 지워질 수 있습니다. 필요한 작업을 저장하고 관련 앱을 먼저 종료하세요.',
    'uninstall.more': '그 외 {count}개 앱',
    'reinstall.kicker': '제거 후 새로 설치',
    'reinstall.title': '앱 {count}개를 재설치할까요?',
    'reinstall.removeNotice': '선택한 앱이 먼저 제거(삭제)됩니다.',
    'reinstall.description': 'winget이 최신 설치 파일을 먼저 받아 검증한 뒤 각 앱을 제거하고 새로 설치합니다. 설치 기술이 바뀌어 제자리 업그레이드가 불가능한 앱을 최신으로 올리는 방법입니다.',
    'reinstall.warning': '설치 파일 검증에 실패하면 제거하지 않습니다. 다만 제거 후 설치가 실패하면 앱이 제거된 상태로 남을 수 있습니다. 관련 앱을 먼저 종료하고 진행하세요.',
    'forceInstall.kicker': '기존 설치 위에 덮어쓰기',
    'forceInstall.title': '앱 {count}개를 강제 설치할까요?',
    'forceInstall.description': '업데이트에서 winget이 설치된 패키지를 찾지 못한 앱입니다. 아래 명령으로 같은 원본의 최신 버전을 기존 설치 위에 강제로 설치합니다.',
    'forceInstall.warning': '보안과 무관한 winget 검사를 건너뜁니다. 설치 경로나 방식이 기존과 다르면 이전 버전이 함께 남을 수 있으니, 완료 후 새 터미널이나 앱에서 버전을 확인하세요.',
    'empty.title': '표시할 항목이 없습니다',
    'empty.loading': '목록을 불러오는 중입니다.',
    'empty.suggestion': '검색 조건을 바꾸거나 새로고침하세요.',
    'empty.wingetMissingTitle': 'winget을 찾을 수 없습니다',
    'empty.wingetMissingBody': 'Windows 10/11에서 Microsoft Store의 "앱 설치 관리자(App Installer)"를 설치한 뒤 새로고침하세요.',
    'log.title': '로그'
  },
  en: {
    'app.title': 'Winget GUI',
    'status.running': 'Running',
    'status.success': 'Complete',
    'status.failed': 'Failed',
    'status.idle': 'Waiting',
    'status.needsAttention': 'Check ID',
    'status.idResolutionDetail': 'The package ID was truncated in winget output, and the full ID could not be resolved automatically. Refresh and try again, or confirm it with winget search: {id}',
    'failure.kind.installer': 'Installer error',
    'failure.kind.installer-busy': 'Install conflict',
    'failure.kind.install-tech': 'Reinstall needed',
    'failure.kind.requires-admin': 'Administrator required',
    'failure.kind.user-scope': 'User scope',
    'failure.kind.not-found': 'ID error',
    'failure.kind.not-applicable': 'Not applicable',
    'failure.kind.hash': 'Hash error',
    'failure.kind.id-resolution': 'Check ID',
    'failure.kind.uninstall': 'Uninstall failed',
    'failure.kind.reinstall': 'Reinstall failed',
    'failure.kind.force-install': 'Force install failed',
    'failure.kind.generic': 'Update failed',
    'failure.advice.installer': 'The existing app may be running, or the uninstall step may need elevation or interactive confirmation. Close related apps, turn off silent install, or retry as administrator.',
    'failure.advice.installer-busy': 'Another installation (Windows Installer) was in progress, so this one failed (error 1618). Wait for Windows Update or the previous package to finish installing, then retry only this item.',
    'failure.advice.install-tech': 'The new version uses a different install technology than the installed one (e.g. Edge, Oh My Posh), so an in-place upgrade is not possible. Retrying will not help — uninstall the app and install the latest version, or use the app’s own updater.',
    'failure.advice.requires-admin': 'Removing the existing version requires administrator permission. Restart the app as administrator, then rerun the failed item.',
    'failure.advice.user-scope': 'This package is installed for the current user only, and winget refuses to change it from this app because it runs as administrator. Retrying will not help — run winget upgrade --id {id} -e in a non-administrator terminal. To manage it from this app in the future, uninstall it and reinstall with winget install --id {id} -e --scope machine.',
    'failure.advice.not-found': 'The package ID from the list does not match an installed package. Refresh to resolve the ID before retrying.',
    'failure.advice.not-applicable': 'The source has a newer version, but it does not apply to this system. Check architecture, install scope, and pinning.',
    'failure.advice.hash': 'The downloaded installer hash does not match the winget manifest, usually a temporary upstream lag. Retry later, or if you trust the source enable "Ignore hash check" in options and retry (this skips integrity verification).',
    'failure.advice.id-resolution': 'The package ID was truncated, so the app did not run an unsafe command. Refresh or confirm the source ID.',
    'failure.advice.uninstall': 'Close the related app and retry. If it still fails, restart as administrator or turn off silent install before uninstalling.',
    'failure.advice.reinstall-uninstall': 'The uninstall step failed, so the install was not attempted (the existing app is untouched). Close the related app and retry; if it keeps failing, restart as administrator.',
    'failure.advice.force-install': 'The force install also failed. Close the related app and retry as administrator, or check the installer error in the log.',
    'failure.advice.reinstall-precheck': 'The installer precheck (download) failed, so nothing was uninstalled (the existing app is untouched). Check your network and retry.',
    'failure.advice.reinstall-precheck-hash': 'The installer hash does not match the winget manifest, so nothing was uninstalled (the existing app is untouched). This usually means the publisher replaced the file before the manifest was updated; retry after the manifest catches up.',
    'failure.advice.reinstall-install': 'The install step failed after the uninstall, so the app may currently be uninstalled. Run the reinstall again to finish installing the latest version.',
    'failure.advice.generic': 'Review the last error in the log and retry only this item.',
    'failure.summary.installer': 'installer {count}',
    'failure.summary.installer-busy': 'install conflict {count}',
    'failure.summary.install-tech': 'reinstall {count}',
    'failure.summary.requires-admin': 'admin required {count}',
    'failure.summary.user-scope': 'user scope {count}',
    'failure.summary.not-found': 'ID {count}',
    'failure.summary.not-applicable': 'not applicable {count}',
    'failure.summary.hash': 'hash {count}',
    'failure.summary.id-resolution': 'ID check {count}',
    'failure.summary.uninstall': 'uninstall {count}',
    'failure.summary.reinstall': 'reinstall failed {count}',
    'failure.summary.force-install': 'force install failed {count}',
    'failure.summary.generic': 'other {count}',
    'language.title': 'Display Language',
    'language.system': 'System language',
    'language.ko': '한국어',
    'language.en': 'English',
    'tooltips.silent': 'Installs or uninstalls quietly without prompts when the package supports it.',
    'tooltips.includeUnknown': 'Includes packages whose current version cannot be detected.',
    'tooltips.includePinned': 'Includes pinned winget packages when winget does not block them.',
    'tooltips.ignoreHash': 'Installs even when the installer hash does not match the manifest (--ignore-security-hash). Skips integrity verification; use only for trusted sources. Enables the global winget setting InstallerHashOverride.',
    'tooltips.force': 'Skips non-security winget checks when upgrading (--force). Also applies to the install step of a reinstall.',
    'tooltips.restartAsAdmin': 'Restarts Winget GUI as administrator after UAC confirmation.',
    'tooltips.reinstall': 'Uninstalls apps whose new version uses a different install technology, then installs the latest version fresh.',
    'tooltips.forceInstall': 'Force-installs the latest version from the same source for apps whose upgrade failed because winget could not find the installed package (winget install --force). Asks for confirmation first.',
    'aria.selectAllVisible': 'Select all visible items',
    'aria.windowControls': 'Window controls',
    'aria.minimize': 'Minimize',
    'aria.restore': 'Restore',
    'aria.maximize': 'Maximize',
    'aria.close': 'Close',
    'aria.updateSummary': 'Update summary',
    'aria.updateOptions': 'Update options',
    'aria.listTools': 'List tools',
    'aria.updateList': 'winget update list',
    'aria.logs': 'Logs',
    'aria.selectPackage': 'Select {name}',
    'native.title': 'Run this as the desktop app',
    'native.body': 'The browser view cannot access winget.',
    'progress.updating': 'Updating selected packages in order',
    'progress.current': '{position}/{total} · {name}',
    'progress.preparing': 'Preparing the next operation',
    'progress.completed': '{completed} of {total} packages processed (including success and failure)',
    'progress.queue': 'Overall package processing progress',
    'progress.ready': 'Select packages to update',
    'progress.action.upgrade': 'Updating',
    'progress.action.uninstall': 'Uninstalling',
    'progress.action.reinstall': 'Reinstalling',
    'progress.action.force-install': 'Force installing',
    'progress.count': '{completed}/{total} processed',
    'progress.uninstalling': 'Uninstalling selected apps in order',
    'progress.reinstalling': 'Reinstalling target apps (uninstall, then latest install)',
    'progress.forceInstalling': 'Force-installing the latest version of target apps',
    'progress.syncing': 'Syncing the winget list',
    'progress.elevating': 'Requesting administrator permission',
    'logs.fetchList': 'Fetching winget upgrade list',
    'logs.listExitCode': 'List command exit code: {code}',
    'logs.noUpdates': 'No updates are available.',
    'logs.wingetMissing': 'The winget executable was not found. Install App Installer.',
    'logs.countMismatch': 'Count check needed: winget {wingetCount}, table {displayedCount}',
    'logs.unknownVersions': '{count} unknown-version packages: enable the option and refresh to include them.',
    'logs.optionsChanged': 'List display options changed. Fetching again.',
    'logs.updateStart': 'Selected update started: {count}',
    'logs.updateComplete': 'Selected update complete',
    'logs.uninstallStart': 'Selected uninstall started: {count}',
    'logs.uninstallComplete': 'Selected uninstall complete',
    'logs.reinstallStart': 'Reinstall started: {count}',
    'logs.reinstallComplete': 'Reinstall complete',
    'logs.forceInstallStart': 'Force install started: {count}',
    'logs.forceInstallComplete': 'Force install complete',
    'logs.reinstallExcluded': 'Excluded self-updating app from reinstall: {name}',
    'logs.cancelRequested': 'Requested cancellation of the active update',
    'logs.elevationRequested': 'Requested app restart as administrator',
    'logs.elevationFailed': 'Administrator restart failed: {message}',
    'logs.alreadyElevated': 'The app is already running as administrator.',
    'logs.empty': 'No logs yet.',
    'alerts.countMismatch': 'winget reported {wingetCount}, but the table shows {displayedCount}.',
    'alerts.unknownHidden': '{count} unknown-version packages may be hidden.',
    'alerts.cachedList': 'List from {time} · checking for updates',
    'alerts.failureSummary': '{count} failed: {summary}',
    'sidebar.kicker': 'winget upgrade',
    'sidebar.title': 'Updates',
    'summary.wingetCount': 'winget count',
    'summary.displayed': 'Displayed',
    'summary.selected': 'Selected',
    'summary.pending': 'Waiting',
    'summary.completed': 'Complete',
    'summary.failed': 'Failed',
    'summary.unknownVersion': 'Unknown version',
    'summary.lastLoaded': 'Last checked',
    'options.title': 'Update Options',
    'options.silent': 'Silent install',
    'options.includeUnknown': 'Include unknown versions',
    'options.includePinned': 'Include pinned packages',
    'options.ignoreHash': 'Ignore hash check',
    'options.force': 'Force install',
    'workspace.title': 'Package Updates',
    'workspace.subtitle': 'Showing {displayedCount} of {wingetCount} from winget',
    'actions.cancel': 'Cancel',
    'actions.refresh': 'Refresh',
    'actions.updateSelected': 'Update Selected',
    'actions.retryFailed': 'Retry Failed',
    'actions.retryFailedUninstall': 'Retry Uninstall',
    'actions.reinstall': 'Reinstall',
    'actions.confirmReinstall': 'Reinstall {count}',
    'actions.forceInstall': 'Force install',
    'actions.confirmForceInstall': 'Force install {count}',
    'actions.uninstallSelected': 'Uninstall Selected',
    'actions.confirmUninstall': 'Uninstall {count}',
    'actions.keep': 'Keep Apps',
    'actions.restartAsAdmin': 'Restart as Admin',
    'actions.elevating': 'Requesting',
    'actions.clear': 'Clear',
    'command.searchPlaceholder': 'Search',
    'command.visibleCount': '{visibleCount}/{totalCount} shown',
    'table.select': 'Select',
    'table.app': 'App',
    'table.packageId': 'Package ID',
    'table.resolvedIdTitle': 'Resolved the truncated winget ID {originalId} to the full ID {id}.',
    'table.current': 'Current',
    'table.update': 'Update',
    'table.source': 'Source',
    'table.status': 'Status',
    'uninstall.kicker': 'Destructive action',
    'uninstall.title': 'Uninstall {count} selected apps?',
    'uninstall.description': 'winget will run each app’s uninstaller. Completed apps will disappear from this list.',
    'uninstall.warning': 'Local app data and settings may also be removed. Save your work and close the related apps first.',
    'uninstall.more': '{count} more apps',
    'reinstall.kicker': 'Uninstall, then install fresh',
    'reinstall.title': 'Reinstall {count} apps?',
    'reinstall.removeNotice': 'The selected apps will be uninstalled first.',
    'reinstall.description': 'winget first downloads and verifies the latest installer, then uninstalls each app and installs it fresh. This is how apps whose install technology changed get updated.',
    'reinstall.warning': 'Nothing is uninstalled if the installer check fails. If the uninstall succeeds but the install still fails, the app may be left uninstalled. Close the related apps before proceeding.',
    'forceInstall.kicker': 'Install over the existing copy',
    'forceInstall.title': 'Force install {count} apps?',
    'forceInstall.description': 'winget could not find the installed package when upgrading these apps. The commands below install the latest version from the same source over the existing installation.',
    'forceInstall.warning': 'This skips non-security winget checks. If the install location or method differs, the old version may remain alongside the new one, so check the version in a new terminal or the app afterwards.',
    'empty.title': 'No items to show',
    'empty.loading': 'Loading the list.',
    'empty.suggestion': 'Change the search or refresh.',
    'empty.wingetMissingTitle': 'winget was not found',
    'empty.wingetMissingBody': 'Install "App Installer" from the Microsoft Store on Windows 10/11, then refresh.',
    'log.title': 'Logs'
  }
};

function supportedLocaleFor(locale) {
  const normalized = String(locale ?? '').trim().toLowerCase().replace('_', '-');
  if (!normalized) {
    return null;
  }

  const primary = normalized.split('-')[0];
  if (supportedLocales.includes(primary)) {
    return primary;
  }

  return null;
}

function normalizedPreference(preference) {
  return languagePreferences.includes(preference) ? preference : defaultLanguagePreference;
}

function interpolate(template, values) {
  if (!values) {
    return template;
  }

  return template.replace(/\{(\w+)\}/g, (match, key) =>
    Object.hasOwn(values, key) ? String(values[key]) : match
  );
}

export function normalizeLocale(locale) {
  return supportedLocaleFor(locale) ?? fallbackLocale;
}

export function detectPreferredLocale(source = globalThis.navigator) {
  const languages = Array.isArray(source)
    ? source
    : Array.isArray(source?.languages) && source.languages.length > 0
      ? source.languages
      : [source?.language];

  for (const language of languages) {
    const locale = supportedLocaleFor(language);
    if (locale) {
      return locale;
    }
  }

  return fallbackLocale;
}

export function resolveLocalePreference(preference = defaultLanguagePreference, systemSource) {
  const normalized = normalizedPreference(preference);
  if (normalized !== 'system') {
    return normalized;
  }

  return detectPreferredLocale(systemSource);
}

export function createTranslator(locale) {
  const activeLocale = normalizeLocale(locale);
  const dictionary = dictionaries[activeLocale] ?? dictionaries[fallbackLocale];

  return {
    locale: activeLocale,
    formatLocale: localeFormatTags[activeLocale] ?? localeFormatTags[fallbackLocale],
    t(key, values) {
      const template = dictionary[key] ?? dictionaries[fallbackLocale][key] ?? key;
      return interpolate(template, values);
    }
  };
}

// Month, day and time, for timestamps that may be from an earlier day.
export function formatDateTimeLabel(date = new Date(), locale = fallbackLocale) {
  const { formatLocale } = createTranslator(locale);

  return new Intl.DateTimeFormat(formatLocale, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

export function formatTimeLabel(date = new Date(), locale = fallbackLocale) {
  const { formatLocale } = createTranslator(locale);

  return new Intl.DateTimeFormat(formatLocale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(date);
}
