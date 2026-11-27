import {
  WinArchGroup,
  WinArchLink,
  WinArchNode,
  WinFlowTour,
  WinNode5TabData,
} from '../../types/infra';
import { WINDOWS_REPORT_SHEETS } from './windowsServerReports';
import {
  FORWARD_PIPELINE_STAGES,
  REVERSE_PIPELINE_STAGES,
  WINDOWS_DATA_TRAPS,
  WINDOWS_TROUBLESHOOTING_TICKETS,
} from './windowsServerLab';

export {
  WINDOWS_REPORT_SHEETS,
  WINDOWS_TROUBLESHOOTING_TICKETS,
  WINDOWS_DATA_TRAPS,
  FORWARD_PIPELINE_STAGES,
  REVERSE_PIPELINE_STAGES,
};

export const WIN_CANVAS_WIDTH = 1460;
export const WIN_CANVAS_HEIGHT = 770;

export const WIN_ARCH_GROUPS: WinArchGroup[] = [
  {
    id: 'grp-san-ext',
    title: 'EXTERNAL SAN STORAGE FABRIC',
    subtitle: 'SAN-SW-A / B · Array LUN 104 · RAID SSDs',
    domain: 'storage',
    x: 20,
    y: 24,
    w: 302,
    h: 722,
  },
  {
    id: 'grp-l4',
    title: 'LAYER 4 — USER MODE (RING 3), WORKLOADS & INSTRUMENTATION',
    subtitle: 'SQL / IIS · Uninstall Registry · lsass.exe · OS Licensing · WinRM :5985',
    domain: 'identity',
    x: 350,
    y: 24,
    w: 774,
    h: 162,
  },
  {
    id: 'grp-l3',
    title: 'LAYER 3 — OS EXECUTIVE & LOGICAL ABSTRACTION',
    subtitle: 'Volumes (C:/E: + Mounts) · Pagefile · OS & w32tm NTP · IP & netstat PIDs',
    domain: 'compute',
    x: 350,
    y: 208,
    w: 774,
    h: 162,
  },
  {
    id: 'grp-l2',
    title: 'LAYER 2 — KERNEL MODE (RING 0) & CORE DRIVERS',
    subtitle: 'MPIO (2/2 Round Robin) · PHYSICALDRIVE0/2 · HAL & Microkernel · NDIS/Firewall',
    domain: 'storage',
    x: 350,
    y: 392,
    w: 774,
    h: 162,
  },
  {
    id: 'grp-l1',
    title: 'LAYER 1 — PHYSICAL HARDWARE & REAR PORT PANEL (Dell PowerEdge R740)',
    subtitle: 'Dual-Port FC HBA (WWPN) · 2S/16C/32T · 128 GiB DDR4 (2667 MHz) · 10GbE NICs',
    domain: 'network',
    x: 350,
    y: 576,
    w: 774,
    h: 170,
  },
  {
    id: 'grp-net-ext',
    title: 'EXTERNAL LAN, AD & COLLECTOR',
    subtitle: 'WinRM Collector · AD-DC-01 · TOR-SW-01 · Firewall',
    domain: 'network',
    x: 1148,
    y: 24,
    w: 292,
    h: 722,
  },
];

function makeExternalInspection(data: WinNode5TabData): WinNode5TabData {
  return data;
}

export const WIN_ARCH_NODES: WinArchNode[] = [
  // ================= LAYER 4 (USER MODE RING 3) =================
  {
    id: 'win-apps',
    name: 'Applications (SQL / IIS)',
    badge: 'sqlservr.exe :1433 · w3wp.exe :443',
    domain: 'compute',
    iconKey: 'database',
    x: 366,
    y: 66,
    w: 178,
    h: 106,
    collectionBadge: 'netstat -anbo + PID',
    rawTag: '*-netstat_anbo.txt',
    inspection: {
      id: 'win-apps',
      name: 'Applications (SQL Server & IIS)',
      subtitle: 'User Mode (Ring 3) · sqlservr.exe (PID 2412) · w3wp.exe (PID 4108)',
      domain: 'compute',
      layerLabel: 'Layer 4 — User Mode (Ring 3)',
      whatItIs: {
        summary:
          'Business workloads running in unprivileged User Mode. SQL Server stores database files on E:\\SQLData\\ and listens on TCP 1433; IIS handles HTTPS requests via w3wp.exe on TCP 443.',
        attributes: ['Executable Name (sqlservr.exe / w3wp.exe)', 'Owning PID', 'Bound TCP Port (:1433 / :443)', 'Data File Path (E:\\SQLData\\Orders.mdf)'],
        clientInsight: 'FinOps & Migration: SQL Server enterprise licensing depends directly on physical CPU cores, while netstat PID bindings prove live upstream/downstream dependencies before cloud migration.',
        insightCategory: 'FinOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'Process-to-Port Mapping', cmd: 'netstat -anbo', privilege: 'Local Administrator (for -b executable names)' },
          { label: 'Running Processes', cmd: 'Get-CimInstance Win32_Process | Select ProcessId, Name, CommandLine', privilege: 'Local Admin for full CommandLine' },
        ],
        rawFilePattern: '*-netstat_anbo.txt',
        syntheticFileName: 'SRV-PROD-01-netstat_anbo.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-netstat_anbo.txt]
  Proto  Local Address          Foreign Address        State           PID
  TCP    0.0.0.0:1433           0.0.0.0:0              LISTENING       2412
  [sqlservr.exe]
  TCP    10.24.16.42:443        10.24.90.15:54112      ESTABLISHED     4108
  [w3wp.exe]`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'PID Join', expression: 'Join Netstat PID -> Win32_Process.ProcessId', example: 'PID 2412 -> sqlservr.exe (:1433)' },
          { name: 'Dependency Edge', expression: 'Filter State=ESTABLISHED AND RemoteIP NOT IN (127.0.0.1, ::1)', example: '10.24.90.15 -> SRV-PROD-01:443' },
        ],
        normalizations: ['Multi-line netstat -anbo blocks merge bracketed [exe] onto the preceding socket row.'],
      },
      reportAndJoins: {
        sheetNumber: 5,
        sheetName: 'Sheet 5: Network & Dependencies',
        filterKey: 'ServerName = SRV-PROD-01',
        joinKeys: ['Owning PID', 'LocalAddress:Port', 'DriveLetter (E:\\SQLData\\)'],
        upstream: ['TOR-SW-01 Client Requests'],
        downstream: ['Logical Volumes (E:\\)', 'IP Config & Active Sockets'],
      },
      traps: [
        {
          id: 'tr-app-1',
          title: 'Installed Software != Running Process',
          severity: 'warning',
          detail: 'SQL Server binaries may appear in Installed Software even if MSSQLSERVER is Stopped/Disabled and unused for years.',
          check: 'Always cross-check Installed Software (Sheet 6) against Win32_Service State=Running and netstat PIDs (Sheet 5).',
        },
      ],
    },
  },
  {
    id: 'win-sw-svc',
    name: 'Software, Patches & Services',
    badge: '64-bit + WOW6432Node · KBs · Win32_Service',
    domain: 'compute',
    iconKey: 'layers',
    x: 554,
    y: 66,
    w: 178,
    h: 106,
    collectionBadge: 'Uninstall Reg + Get-HotFix',
    rawTag: '*-INSTALLED_SFTWR.txt',
    trapTag: 'Never run Win32_Product',
    inspection: {
      id: 'win-sw-svc',
      name: 'Installed Software, Patches & Windows Services',
      subtitle: '64-bit + WOW6432Node Uninstall Hives · Get-HotFix · Win32_Service',
      domain: 'compute',
      layerLabel: 'Layer 4 — User Mode (Ring 3)',
      whatItIs: {
        summary:
          'Tracks all installed applications, Microsoft security KB hotfixes, and background Windows Services including startup mode and domain service logon accounts.',
        attributes: ['DisplayName, DisplayVersion, Publisher, InstallDate', 'HotFixID & InstalledOn', 'Service Name, StartMode, State, StartName'],
        clientInsight: 'SecOps & FinOps: Exposes unpatched OS hosts, risky custom service accounts (CORP\\svc_sqlprod), and commercial software exposure without causing MSI repair outages.',
        insightCategory: 'SecOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'Safe Software Inventory', cmd: 'Get-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*, HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\* | Select DisplayName, DisplayVersion, Publisher, InstallDate', privilege: 'Standard Read / Local Admin' },
          { label: 'Patches & Services', cmd: 'Get-HotFix ; Get-CimInstance Win32_Service | Select Name, StartMode, State, StartName', privilege: 'Standard Read / WinRM' },
        ],
        rawFilePattern: '*-INSTALLED_SFTWR.txt, *-Services.txt, *-SRVINFO_HOTFIXES.txt',
        syntheticFileName: 'SRV-PROD-01-INSTALLED_SFTWR.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-INSTALLED_SFTWR.txt]
DisplayName    : Microsoft SQL Server 2019 (64-bit)
DisplayVersion : 15.0.4375.4
Publisher      : Microsoft Corporation
InstallDate    : 20230314
Hive           : x64

[SRV-PROD-01-Services.txt]
Name: MSSQLSERVER | StartMode: Auto | State: Running | StartName: CORP\\svc_sqlprod`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'Union Deduplication', expression: 'DISTINCT(DisplayName + DisplayVersion + Architecture)', example: '46 Unique Packages (x64 + x86)' },
        ],
        normalizations: ['Parse InstallDate YYYYMMDD -> YYYY-MM-DD; tag built-in LocalSystem/NetworkService vs Domain StartName.'],
      },
      reportAndJoins: {
        sheetNumber: 6,
        sheetName: 'Sheet 6: Software, Patches & Services',
        filterKey: 'ServerName = SRV-PROD-01',
        joinKeys: ['ServerName'],
        upstream: ['Collection Interface (WinRM)'],
        downstream: ['Sheet 6 Software, Patches & Services'],
      },
      traps: [
        {
          id: 'tr-sw-1',
          title: 'NEVER Run Win32_Product in Production',
          severity: 'critical',
          detail: 'Win32_Product triggers msiexec consistency checks/repairs across every installed MSI package, spiking CPU and logging false repair events.',
          check: 'Verify collection script uses HKLM Uninstall registry hives (x64 + WOW6432Node), never Win32_Product.',
        },
      ],
    },
  },
  {
    id: 'win-lsass',
    name: 'Identity (lsass.exe) & Licensing',
    badge: 'Local SAM · AD Auth · KMS/MAK',
    domain: 'identity',
    iconKey: 'shield',
    x: 742,
    y: 66,
    w: 178,
    h: 106,
    collectionBadge: 'Get-LocalUser + SLP',
    rawTag: '*-Get_LocalUser.txt',
    trapTag: 'No unscoped Get-ADUser',
    inspection: {
      id: 'win-lsass',
      name: 'Security Authority (lsass.exe), Users & OS Licensing',
      subtitle: 'Local SAM vs. AD Kerberos · LocalGroupMember · SoftwareLicensingProduct',
      domain: 'identity',
      layerLabel: 'Layer 4 — User Mode (Ring 3)',
      whatItIs: {
        summary:
          'Local Security Authority Subsystem (lsass.exe) validates logins against Local SAM or AD Kerberos tickets, while SoftwareLicensingProduct tracks technical OS activation (KMS/MAK/OEM).',
        attributes: ['Local Users (Enabled, LastLogon, PasswordExpires)', 'Administrators Group Membership', 'OS LicenseStatus (1=Licensed), Channel, PartialProductKey'],
        clientInsight: 'SecOps & FinOps: Identifies shadow admins in Local Administrators and prevents confusing KMS technical activation with commercial CAL/core compliance.',
        insightCategory: 'SecOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'Local Users & Groups', cmd: 'Get-LocalUser ; Get-LocalGroupMember -Group "Administrators" ; net localgroup', privilege: 'WinRM / Local Admin', scope: 'Run Get-ADUser ONLY on Domain Controllers, never member servers' },
          { label: 'OS Activation (Filtered AppID)', cmd: 'Get-CimInstance SoftwareLicensingProduct -Filter "ApplicationID=\'55c92734-d682-4d71-983e-d6ec3f16059f\' AND PartialProductKey IS NOT NULL" ; slmgr.vbs /dlv', privilege: 'Standard / Admin' },
        ],
        rawFilePattern: '*-Get_LocalUser.txt, *-Net_User.txt, *-License_Info.txt',
        syntheticFileName: 'SRV-PROD-01-License_Info.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-License_Info.txt]
Name                 : Windows(R), ServerDatacenter edition
ApplicationId        : 55c92734-d682-4d71-983e-d6ec3f16059f
Description          : VOLUME_KMSCLIENT channel
PartialProductKey    : V3W4X
LicenseStatus        : 1 (Licensed)
GracePeriodRemaining : 257760 min (179.0 days)`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'LicenseStatus Decode', expression: '1 -> Licensed, 0 -> Unlicensed, 2 -> OOBGrace, 5 -> Notification', example: '1 -> Licensed (KMS)' },
          { name: 'Grace Days', expression: 'ROUND(GracePeriodRemaining / 1440, 1)', example: '257760 / 1440 = 179.0 Days' },
        ],
        normalizations: ['Bridge LocalGroupMember M:N relationships using User_ID and Group_ID.'],
      },
      reportAndJoins: {
        sheetNumber: 7,
        sheetName: 'Sheet 7: Users & Groups / Sheet 8: OS License',
        filterKey: 'ServerName = SRV-PROD-01',
        joinKeys: ['User_ID', 'Group_ID', 'ServerName'],
        upstream: ['AD-DC-01 (Kerberos :88)'],
        downstream: ['Sheet 7 Users & Groups', 'Sheet 8 OS License'],
      },
      traps: [
        {
          id: 'tr-id-1',
          title: 'Never Run Unscoped Get-ADUser -Filter * on Member Servers',
          severity: 'critical',
          detail: 'Running AD queries from every member server floods domain controllers and duplicates the full corporate directory across every host.',
          check: 'Member servers query Local SAM; query AD strictly once on Domain Controllers.',
        },
        {
          id: 'tr-id-2',
          title: 'Technical Activation != Commercial CAL Compliance',
          severity: 'warning',
          detail: 'LicenseStatus=1 only verifies KMS/MAK activation; legal compliance still requires sufficient physical core packs and User/Device CALs.',
          check: 'Reconcile Sheet 8 activation against Sheet 2 Physical Cores.',
        },
      ],
    },
  },
  {
    id: 'win-winrm',
    name: 'Collection Interface (WinRM)',
    badge: 'PowerShell / CIM :5985/5986 · WMI',
    domain: 'identity',
    iconKey: 'terminal',
    x: 930,
    y: 66,
    w: 178,
    h: 106,
    collectionBadge: 'WinRM / CIM HTTPS',
    rawTag: '*-SERVER_BRIEF.txt',
    inspection: {
      id: 'win-winrm',
      name: 'Collection Interface (WinRM / CIM / WMI)',
      subtitle: 'TCP 5985 (HTTP) / 5986 (HTTPS) · PowerShell Remoting vs Legacy DCOM',
      domain: 'identity',
      layerLabel: 'Layer 4 — Instrumentation Desk',
      whatItIs: {
        summary:
          'Single-port WS-Management gateway enabling the Data Collector to execute read-only PowerShell & CIM discovery scripts across thousands of Windows hosts without installing persistent agents.',
        attributes: ['WinRM Listener Ports (5985/5986)', 'Kerberos Negotiate Auth', 'CIM / WMI Namespaces (root\\cimv2, root\\wmi)'],
        clientInsight: 'InfraOps: Preferred over legacy WMI/DCOM (TCP 135 + dynamic high ports 49152-65535), which firewalls routinely block.',
        insightCategory: 'InfraOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'Test WinRM Endpoint', cmd: 'Test-WSMan -ComputerName SRV-PROD-01.corp.local ; Invoke-Command -ComputerName SRV-PROD-01 -ScriptBlock { Get-ComputerInfo }', privilege: 'WinRM Remote Management + Local Admin for hardware/MPIO' },
        ],
        rawFilePattern: '*-SERVER_BRIEF.txt (Collection Bundle)',
        syntheticFileName: 'SRV-PROD-01-winrm_session.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: Collection Execution Log]
Target       : SRV-PROD-01.corp.local (WinRM :5985 Kerberos)
Auth Context : CORP\\svc_collector (Local Administrators)
Artifacts    : 14 raw .txt/.htm files generated (1.42 MB)`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'Collection Completeness %', expression: '(Expected_Raw_Files_Present / 14) * 100', example: '14 / 14 = 100% Upload Complete' },
        ],
        normalizations: ['Verify file sizes > 0 bytes and timestamps before kicking off downstream Python parsers.'],
      },
      reportAndJoins: {
        sheetNumber: 1,
        sheetName: 'Sheet 1: Server General Info',
        filterKey: 'ServerName = SRV-PROD-01',
        joinKeys: ['FQDN / ServerName'],
        upstream: ['Data Collector Node (:5985/5986)'],
        downstream: ['All Layer 1–4 OS/WMI Collectors'],
      },
      traps: [
        {
          id: 'tr-winrm-1',
          title: '5-Minute Clock Drift Breaks WinRM Kerberos Auth',
          severity: 'critical',
          detail: 'Even with valid admin credentials, Kerberos rejects WinRM sessions if SRV-PROD-01 clock drifts >5 minutes from AD-DC-01.',
          check: 'Run w32tm /query /status on failed WinRM hosts.',
        },
      ],
    },
  },

  // ================= LAYER 3 (OS EXECUTIVE & LOGICAL) =================
  {
    id: 'win-volumes',
    name: 'Logical Volumes (C:\\, E:\\ + Mounts)',
    badge: 'C:\\ 100G · E:\\ 500G · E:\\SQLData\\ 1500G',
    domain: 'storage',
    iconKey: 'disk',
    x: 366,
    y: 250,
    w: 178,
    h: 106,
    collectionBadge: 'Win32_Volume + diskpart',
    rawTag: '*-DSKPART_VOLS.txt',
    trapTag: 'Includes Mount Points',
    inspection: {
      id: 'win-volumes',
      name: 'Logical Volumes & NTFS Folder Mount Points',
      subtitle: 'C:\\ (100 GiB) · E:\\ (500 GiB) · E:\\SQLData\\ (1500 GiB Mount Point)',
      domain: 'storage',
      layerLabel: 'Layer 3 — OS Executive',
      whatItIs: {
        summary:
          'Filesystem layer formatting raw disk partitions into NTFS/ReFS volumes. Includes traditional drive letters AND drive-less NTFS folder mount points like E:\\SQLData\\.',
        attributes: ['DriveLetter / Mount Path', 'Volume Label & FileSystem (NTFS/ReFS)', 'Total GiB, Used GiB, Free GiB, Utilization %'],
        clientInsight: 'FinOps & InfraOps: Captures hidden 1.5+ TB SQL mount points that naive Win32_LogicalDisk scripts miss completely.',
        insightCategory: 'InfraOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'All Volumes incl. Mount Points', cmd: 'Get-CimInstance Win32_Volume | Where {$_.DriveType -eq 3} | Select Name, Label, FileSystem, Capacity, FreeSpace', privilege: 'Standard / Admin' },
          { label: 'Diskpart Volume List', cmd: 'echo list volume | diskpart', privilege: 'Local Administrator' },
        ],
        rawFilePattern: '*-DSKPART_VOLS.txt & *-Logical_Disks.txt',
        syntheticFileName: 'SRV-PROD-01-DSKPART_VOLS.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-DSKPART_VOLS.txt]
  Volume ###  Ltr  Label            Fs     Type        Size     Status
  ----------  ---  ---------------  -----  ----------  -------  ---------
  Volume 1     C   OS_System        NTFS   Partition    99 GB   Healthy
  Volume 2     E   SQL_Binaries     NTFS   Partition   500 GB   Healthy
  Volume 3         SQL_UserDB_LUN   NTFS   Partition  1500 GB   Healthy
    Mount Path: E:\\SQLData\\`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'Bytes to GiB', expression: 'ROUND(Bytes / (1024^3), 2)', example: '1610612736000 / 1073741824 = 1500.00 GiB' },
          { name: 'Used & Utilization %', expression: 'Used = Total - Free; Util% = ROUND((Used / Total) * 100, 1)', example: '1125 / 1500 = 75.0%' },
        ],
        normalizations: ['Never skip blank DriveLetter rows if Name matches [A-Z]:\\\\.+ (folder mount point).'],
      },
      reportAndJoins: {
        sheetNumber: 4,
        sheetName: 'Sheet 4: Storage & Disks',
        filterKey: 'DiskNumber = 2 / ServerName = SRV-PROD-01',
        joinKeys: ['DiskNumber', 'DeviceID', 'MountPath'],
        upstream: ['Applications (SQL Server E:\\SQLData\\)'],
        downstream: ['Physical Block Disks (PHYSICALDRIVE2)'],
      },
      traps: [
        {
          id: 'tr-vol-1',
          title: 'Win32_LogicalDisk Misses Folder Mount Points',
          severity: 'critical',
          detail: 'Win32_LogicalDisk only returns volumes assigned a drive letter (C:, E:), missing E:\\SQLData\\ (1,500 GiB)!',
          check: 'Always use Win32_Volume or Get-Volume / diskpart list volume.',
        },
        {
          id: 'tr-vol-2',
          title: 'NEVER Sum Physical Disk + Logical Volume Capacity',
          severity: 'critical',
          detail: 'Adding PHYSICALDRIVE2 (2,000 GiB) + E: (500 GiB) + E:\\SQLData (1,500 GiB) turns 2 TB into 4 TB.',
          check: 'Separate Physical Disk totals from Logical Volume capacity in Sheet 4.',
        },
      ],
    },
  },
  {
    id: 'win-vmm',
    name: 'Virtual Memory (pagefile.sys)',
    badge: '16384 MB Alloc · 4120 MB Peak',
    domain: 'compute',
    iconKey: 'layers',
    x: 554,
    y: 250,
    w: 178,
    h: 106,
    collectionBadge: 'Win32_PageFileUsage',
    rawTag: '*-PageFile.txt',
    trapTag: 'Pagefile != 100% RAM',
    inspection: {
      id: 'win-vmm',
      name: 'Virtual Memory Manager & pagefile.sys',
      subtitle: 'AllocatedBaseSize · CurrentUsage · PeakUsage (MB)',
      domain: 'compute',
      layerLabel: 'Layer 3 — OS Executive',
      whatItIs: {
        summary:
          'Coordinates physical RAM pages and disk-backed C:\\pagefile.sys paging files. Proactively moves idle memory pages to disk to preserve free RAM.',
        attributes: ['Pagefile Path (C:\\pagefile.sys)', 'AllocatedBaseSize (MB)', 'CurrentUsage / PeakUsage (MB)'],
        clientInsight: 'InfraOps: Prevents false "server out of memory" escalations caused by misinterpreting normal pagefile activity.',
        insightCategory: 'InfraOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'Pagefile Telemetry', cmd: 'Get-CimInstance Win32_PageFileUsage | Select Name, AllocatedBaseSize, CurrentUsage, PeakUsage', privilege: 'Standard / WinRM' },
        ],
        rawFilePattern: '*-PageFile.txt',
        syntheticFileName: 'SRV-PROD-01-PageFile.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-PageFile.txt]
Name              : C:\\pagefile.sys
AllocatedBaseSize : 16384
CurrentUsage      : 1240
PeakUsage         : 4120`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'Pagefile GiB', expression: 'ROUND(AllocatedBaseSize / 1024, 2)', example: '16384 MB / 1024 = 16.00 GiB' },
        ],
        normalizations: ['Keep Pagefile separate from Physical RAM DIMM sum (Sheet 2).'],
      },
      reportAndJoins: {
        sheetNumber: 2,
        sheetName: 'Sheet 2: Compute (CPU & RAM)',
        filterKey: 'ServerName = SRV-PROD-01',
        joinKeys: ['ServerName'],
        upstream: ['Applications & Services'],
        downstream: ['RAM DIMMs (Layer 1)'],
      },
      traps: [
        {
          id: 'tr-vmm-1',
          title: 'Pagefile Usage Does NOT Prove Physical RAM Is 100% Full',
          severity: 'warning',
          detail: 'Windows writes idle kernel/app pages to pagefile.sys proactively even when 40%+ physical RAM is free.',
          check: 'Evaluate Available MBytes performance counters before declaring RAM exhaustion.',
        },
      ],
    },
  },
  {
    id: 'win-os-ntp',
    name: 'OS Build, Uptime & w32tm NTP',
    badge: 'Win 2022 (20348) · 48.2d · NTP OK',
    domain: 'compute',
    iconKey: 'layers',
    x: 742,
    y: 250,
    w: 178,
    h: 106,
    collectionBadge: 'Win32_OS + w32tm',
    rawTag: '*-System_info.txt',
    inspection: {
      id: 'win-os-ntp',
      name: 'OS Build, Uptime & w32tm NTP Clock Sync',
      subtitle: 'Win32_OperatingSystem · systeminfo · w32tm /query /status',
      domain: 'compute',
      layerLabel: 'Layer 3 — OS Executive',
      whatItIs: {
        summary:
          'Tracks exact OS Edition/Build, installation timestamp, reboot uptime, and authoritative AD/NTP clock drift telemetry.',
        attributes: ['OS Caption, Version & BuildNumber', 'InstallDate & LastBootUpTime', 'Uptime Days', 'w32tm Stratum, Source & Phase Offset'],
        clientInsight: 'SecOps & InfraOps: High uptime highlights missing kernel patch reboots; NTP clock drift >5 min breaks domain Kerberos & WinRM collection.',
        insightCategory: 'SecOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'OS & Boot Time', cmd: 'Get-CimInstance Win32_OperatingSystem | Select Caption, BuildNumber, InstallDate, LastBootUpTime', privilege: 'Standard' },
          { label: 'NTP Drift Check', cmd: 'w32tm /query /status', privilege: 'Standard' },
        ],
        rawFilePattern: '*-System_info.txt, *-SRVINFO_HOTFIXES.txt',
        syntheticFileName: 'SRV-PROD-01-System_info.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-System_info.txt]
Caption        : Microsoft Windows Server 2022 Datacenter
BuildNumber    : 20348
LastBootUpTime : 2026-10-09 04:12:00
[w32tm /query /status]
Source         : AD-DC-01.corp.local
Phase Offset   : +0.0041200s (< 5 min threshold)`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'Uptime Days', expression: 'ROUND((Collection_TS - LastBootUpTime) / 86400, 1)', example: '48.2 Days' },
        ],
        normalizations: ['Flag Phase Offset > 300s (5 minutes) as Kerberos Sync Risk.'],
      },
      reportAndJoins: {
        sheetNumber: 1,
        sheetName: 'Sheet 1: Server General Info',
        filterKey: 'ServerName = SRV-PROD-01',
        joinKeys: ['FQDN / ServerName'],
        upstream: ['lsass.exe Kerberos Auth'],
        downstream: ['AD-DC-01 (UDP 123 NTP)'],
      },
      traps: [
        {
          id: 'tr-os-1',
          title: 'Timezone-Unaware Boot Timestamps Skew Uptime',
          severity: 'warning',
          detail: 'Comparing raw local LastBootUpTime against UTC collector timestamps creates negative or +/- 12h uptime errors.',
          check: 'Normalize both WMI DMTF/ISO timestamps to UTC with timezone offset before subtracting.',
        },
      ],
    },
  },
  {
    id: 'win-sockets',
    name: 'IP Config & Active Sockets',
    badge: '10.24.16.42 · netstat -anbo',
    domain: 'network',
    iconKey: 'nic',
    x: 930,
    y: 250,
    w: 178,
    h: 106,
    collectionBadge: 'ipconfig + netstat',
    rawTag: '*-ipconfig.txt',
    trapTag: 'LISTENING != Reachable',
    inspection: {
      id: 'win-sockets',
      name: 'IP Configuration, Routing Table & Active Sockets',
      subtitle: '10.24.16.42/24 · GW 10.24.16.1 · netstat -rn & netstat -anbo',
      domain: 'network',
      layerLabel: 'Layer 3 — OS Executive',
      whatItIs: {
        summary:
          'Logical TCP/IP stack binding IPv4/IPv6 addresses, subnet masks, default gateways, static routes, and listening/established TCP sockets back to Process PIDs.',
        attributes: ['IPv4, Subnet Mask, Default Gateway, DNS', 'DHCP Enabled Flag', 'Routing Table (netstat -rn)', 'TCP/UDP Socket States + Owning PID'],
        clientInsight: 'Migration & SecOps: Maps live server-to-server traffic dependencies before subnet changes or firewall cutovers.',
        insightCategory: 'SecOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'IP & Routes', cmd: 'ipconfig /all ; netstat -rn ; Get-NetIPConfiguration', privilege: 'Standard' },
          { label: 'Sockets + Exe PIDs', cmd: 'netstat -anbo ; Get-NetTCPConnection', privilege: 'Admin for -b executable resolution' },
        ],
        rawFilePattern: '*-ipconfig.txt, *-NETSTAT_RN.txt, *-netstat_anbo.txt',
        syntheticFileName: 'SRV-PROD-01-ipconfig.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-ipconfig.txt]
Ethernet adapter NIC-0:
   Physical Address : 00-50-56-AA-10-A1
   DHCP Enabled     : No
   IPv4 Address     : 10.24.16.42
   Subnet Mask      : 255.255.255.0
   Default Gateway  : 10.24.16.1`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'Subnet CIDR', expression: 'MaskBits(SubnetMask) appended to IPv4', example: '10.24.16.42 / 255.255.255.0 -> 10.24.16.42/24' },
        ],
        normalizations: ['Bind MACAddress from ipconfig /all to physical NIC (Sheet 5).'],
      },
      reportAndJoins: {
        sheetNumber: 5,
        sheetName: 'Sheet 5: Network & Dependencies',
        filterKey: 'ServerName = SRV-PROD-01',
        joinKeys: ['LocalAddress:Port', 'MACAddress', 'Owning PID'],
        upstream: ['Applications (SQL/IIS)'],
        downstream: ['NDIS & TCP/IP Stack'],
      },
      traps: [
        {
          id: 'tr-sock-1',
          title: 'netstat LISTENING Does NOT Prove External Reachability',
          severity: 'warning',
          detail: 'Local TCP 1433 LISTENING only confirms sqlservr.exe is bound on the OS; Host Defender Firewall or Corporate Firewall ACLs may still drop inbound packets.',
          check: 'Verify Firewall Rules + L3 perimeter ACLs before certifying port openness.',
        },
      ],
    },
  },

  // ================= LAYER 2 (KERNEL MODE RING 0) =================
  {
    id: 'win-mpio',
    name: 'MPIO Multipath Engine',
    badge: '2/2 Active Paths (Round Robin)',
    domain: 'storage',
    iconKey: 'disk',
    x: 366,
    y: 434,
    w: 178,
    h: 106,
    isMpioNode: true,
    collectionBadge: 'mpclaim -s -d',
    rawTag: '*-MPIO_DISK_INFO.txt',
    trapTag: 'No MPIO = 2x Disks',
    inspection: {
      id: 'win-mpio',
      name: 'MPIO Multipath I/O Driver Engine',
      subtitle: 'Ring 0 DSM · Merges Dual HBA Paths -> Single PHYSICALDRIVE2',
      domain: 'storage',
      layerLabel: 'Layer 2 — Kernel Mode (Ring 0)',
      whatItIs: {
        summary:
          'Kernel storage filter driver that aggregates multiple physical FC/iSCSI paths carrying the same LUN NAA ID into one resilient block disk and fails over transparently if a cable drops.',
        attributes: ['MPIO Disk ID & System Disk #', 'Path Count (Active vs Standby)', 'Load Balance Policy (Round Robin / Failover Only)', 'DSM Vendor Name'],
        clientInsight: 'InfraOps: Prevents catastrophic storage corruption and flags single-path SPOF servers before SAN maintenance windows.',
        insightCategory: 'InfraOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'MPIO Path Status', cmd: 'mpclaim -s -d', privilege: 'Local Administrator' },
          { label: 'WMI MPIO Telemetry', cmd: 'Get-CimInstance -Namespace root\\wmi -ClassName mpio_disk_info', privilege: 'Local Administrator' },
        ],
        rawFilePattern: '*-MPIO_DISK_INFO.txt',
        syntheticFileName: 'SRV-PROD-01-MPIO_DISK_INFO.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-MPIO_DISK_INFO.txt]
MPIO Disk    System Disk  LB Policy    Paths
---------------------------------------------
MPIO Disk0   Disk 2       Round Robin  2 Active/Optimized
  Path 0000000077030000 -> HBA-P1 (SAN-SW-A)
  Path 0000000077040000 -> HBA-P2 (SAN-SW-B)`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'SPOF Check', expression: 'IF PathCount < 2 ON SAN_LUN THEN "SPOF Warning" ELSE "Redundant"', example: '2 Paths -> Redundant (1 Path -> SPOF)' },
        ],
        normalizations: ['Join System Disk "Disk 2" -> Physical Disk DeviceID \\\\.\\PHYSICALDRIVE2.'],
      },
      reportAndJoins: {
        sheetNumber: 3,
        sheetName: 'Sheet 3: HBA & SAN Connectivity',
        filterKey: 'DeviceID = \\\\.\\PHYSICALDRIVE2',
        joinKeys: ['PortWWN / NodeWWN', 'DeviceID'],
        upstream: ['Physical Block Disks (PHYSICALDRIVE2)'],
        downstream: ['Dual-Port FC HBA (HBA-P1 / HBA-P2)'],
      },
      traps: [
        {
          id: 'tr-mpio-1',
          title: 'Missing MPIO Makes 1 SAN LUN Appear as 2 Physical Disks',
          severity: 'critical',
          detail: 'If MPIO is disabled when zoning dual fabrics, Windows mounts the same 2 TB LUN twice—doubling reported disk inventory and risking partition corruption.',
          check: 'Verify mpclaim -s -d path counts match unique LUN NAA IDs.',
        },
      ],
    },
  },
  {
    id: 'win-pdisks',
    name: 'Physical Block Disks',
    badge: 'PHYSICALDRIVE0 (100G) & 2 (2000G GPT)',
    domain: 'storage',
    iconKey: 'disk',
    x: 554,
    y: 434,
    w: 178,
    h: 106,
    collectionBadge: 'Get-Disk + Win32_DiskDrive',
    rawTag: '*-PHYSICAL_DISKS.HTM',
    trapTag: 'COUNT DISTINCT DeviceID',
    inspection: {
      id: 'win-pdisks',
      name: 'Physical Block Disks (\\\\.\\PHYSICALDRIVE0..2)',
      subtitle: 'Local Boot RAID (100 GiB GPT) + SAN LUN 104 (2000 GiB GPT)',
      domain: 'storage',
      layerLabel: 'Layer 2 — Kernel Mode (Ring 0)',
      whatItIs: {
        summary:
          'Raw SCSI/NVMe/FC block devices exposed by Kernel storage drivers before filesystems are layered on top. Holds GPT/MBR partition tables and hardware NAA serial identifiers.',
        attributes: ['DiskNumber & DeviceID (\\\\.\\PHYSICALDRIVE#)', 'BusType (RAID / Fibre Channel / iSCSI)', 'SCSI Bus/Target/LUN ID & Unique NAA ID', 'Partition Style (GPT vs MBR) & Raw Size (GiB)'],
        clientInsight: 'FinOps & InfraOps: UniqueId / NAA ID links Windows OS disks straight back to the Storage Array LUN billing record.',
        insightCategory: 'FinOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'PowerShell Disk Topology', cmd: 'Get-Disk | Select Number, FriendlyName, BusType, UniqueId, PartitionStyle, Size', privilege: 'Local Administrator' },
          { label: 'WMI Physical Drives', cmd: 'Get-CimInstance Win32_DiskDrive | Select Index, DeviceID, InterfaceType, SCSILogicalUnit, Size', privilege: 'Standard / Admin' },
        ],
        rawFilePattern: '*-PHYSICAL_DISKS.HTM & *-DSKPART_LIST.txt',
        syntheticFileName: 'SRV-PROD-01-PHYSICAL_DISKS.HTM',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-PHYSICAL_DISKS.HTM]
Index | DeviceID            | BusType | SCSILUN | Partition | Size (Bytes)
0     | \\\\.\\PHYSICALDRIVE0 | RAID    | 0       | GPT       | 107374182400
2     | \\\\.\\PHYSICALDRIVE2 | FC      | 104     | GPT       | 2147483648000`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'Total Disk Count', expression: 'COUNT(DISTINCT DeviceID)', example: 'COUNT(PHYSICALDRIVE0, PHYSICALDRIVE2) = 2 Disks' },
          { name: 'Raw GiB', expression: 'ROUND(Size / 1024^3, 2)', example: '2147483648000 / 1073741824 = 2000.00 GiB' },
        ],
        normalizations: ['Never sum Physical Disk Size + Logical Volume Size in total server capacity KPIs.'],
      },
      reportAndJoins: {
        sheetNumber: 4,
        sheetName: 'Sheet 4: Storage & Disks',
        filterKey: 'DeviceID = \\\\.\\PHYSICALDRIVE2',
        joinKeys: ['DeviceID', 'DiskNumber', 'UniqueId (NAA)'],
        upstream: ['Logical Volumes (C:\\, E:\\)'],
        downstream: ['MPIO Multipath Engine'],
      },
      traps: [
        {
          id: 'tr-pd-1',
          title: 'Decimal GB (1000^3) vs Binary GiB (1024^3)',
          severity: 'warning',
          detail: 'Dividing raw bytes by 1024^3 gives 93.13 GiB for a 100,000,000,000-byte disk; labeling it "GB" triggers client confusion.',
          check: 'Keep binary divisor 1024^3 paired explicitly with "GiB" unit headers.',
        },
      ],
    },
  },
  {
    id: 'win-kernel',
    name: 'HAL & Microkernel (Ring 0)',
    badge: 'ntoskrnl.exe · hal.dll (Privileged)',
    domain: 'compute',
    iconKey: 'cpu',
    x: 742,
    y: 434,
    w: 178,
    h: 106,
    collectionBadge: 'Kernel Mode Boundary',
    rawTag: '*-System_info.txt',
    inspection: {
      id: 'win-kernel',
      name: 'Windows Microkernel & Hardware Abstraction Layer (hal.dll)',
      subtitle: 'Ring 0 Privileged Execution Core · Direct Hardware Dispatch',
      domain: 'compute',
      layerLabel: 'Layer 2 — Kernel Mode (Ring 0)',
      whatItIs: {
        summary:
          'Privileged OS core running directly on CPU Ring 0. Arbitrates interrupts, memory protection, and kernel storage/network drivers. Driver faults here trigger a Blue Screen (BSOD).',
        attributes: ['Kernel Architecture (x64)', 'PAE / DEP / VBS Security State', 'Kernel Driver Versions'],
        clientInsight: 'InfraOps: Explains why outdated HBA or NIC kernel drivers must be inventoried alongside OS patches to avoid production BSODs.',
        insightCategory: 'InfraOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'Kernel Drivers Check', cmd: 'Get-CimInstance Win32_SystemDriver | Where {$_.State -eq "Running"} | Select Name, PathName, State', privilege: 'Standard / Admin' },
        ],
        rawFilePattern: '*-System_info.txt',
        syntheticFileName: 'SRV-PROD-01-System_info.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-System_info.txt]
System Type : x64-based PC
Kernel      : ntoskrnl.exe (10.0.20348.2700)
HAL         : hal.dll ACPI x64-based PC`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'Architecture Tag', expression: 'Normalize "x64-based PC" -> "x86_64"', example: '64-bit OS' },
        ],
        normalizations: ['Flag mismatched HBA/NIC kernel driver dates across cluster nodes.'],
      },
      reportAndJoins: {
        sheetNumber: 1,
        sheetName: 'Sheet 1: Server General Info',
        filterKey: 'ServerName = SRV-PROD-01',
        joinKeys: ['ServerName'],
        upstream: ['Layer 3 OS Executive'],
        downstream: ['Layer 1 CPU & Hardware'],
      },
      traps: [
        {
          id: 'tr-kern-1',
          title: '32-bit OS Architecture vs 64-bit Hardware',
          severity: 'warning',
          detail: 'Old OS builds can limit addressable RAM even when 128 GiB DIMMs are physically seated.',
          check: 'Verify OSArchitecture = 64-bit matches x64 CPU sockets.',
        },
      ],
    },
  },
  {
    id: 'win-ndis',
    name: 'NDIS, TCP/IP & Host Firewall',
    badge: 'tcpip.sys · Defender FW',
    iscsiBadge: 'tcpip.sys · iSCSI Initiator :3260',
    domain: 'network',
    iconKey: 'shield',
    x: 930,
    y: 434,
    w: 178,
    h: 106,
    collectionBadge: 'Get-NetFirewallRule',
    rawTag: '*-NETSTAT_RN.txt',
    inspection: {
      id: 'win-ndis',
      name: 'NDIS Driver, TCP/IP Stack & Windows Defender Firewall',
      subtitle: 'tcpip.sys · NIC Teaming (LBFO/SET) · Software iSCSI Initiator :3260',
      domain: 'network',
      layerLabel: 'Layer 2 — Kernel Mode (Ring 0)',
      whatItIs: {
        summary:
          'Kernel networking pipeline bridging logical sockets to physical Ethernet NICs, enforcing Windows Defender Firewall rules and carrying iSCSI storage TCP/3260 sessions when FC HBAs are not used.',
        attributes: ['Firewall Profile Status (Domain/Private/Public)', 'NIC Team Members & Failover Mode', 'iSCSI Target Sessions (:3260)'],
        clientInsight: 'SecOps & InfraOps: Proves why a port shown as LISTENING in netstat can still be blocked locally by the Windows Host Firewall.',
        insightCategory: 'SecOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'Host Firewall Profile & Rules', cmd: 'Get-NetFirewallProfile | Select Name, Enabled, DefaultInboundAction ; Get-NetFirewallRule -Enabled True -Direction Inbound', privilege: 'Local Admin' },
          { label: 'iSCSI Sessions', cmd: 'Get-IscsiSession | Select SessionIdentifier, TargetNodeAddress, IsConnected', privilege: 'Local Admin' },
        ],
        rawFilePattern: '*-NETSTAT_RN.txt',
        syntheticFileName: 'SRV-PROD-01-NETSTAT_RN.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: Firewall & Routing]
DomainProfile: Enabled=True | DefaultInboundAction=Block
Rule Allow_SQL_1433: LocalPort=1433 | Action=Allow | RemoteAddress=10.24.0.0/16
Persistent Routes: 0.0.0.0/0 -> 10.24.16.1 Metric 25`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'Effective Port Reachability', expression: 'netstat(LISTENING) AND HostFW(Allow) AND PerimeterFW(Allow)', example: '1433 Internal Allowed / External Blocked' },
        ],
        normalizations: ['Bind NIC Teaming logical interfaces down to underlying physical NIC MACs.'],
      },
      reportAndJoins: {
        sheetNumber: 5,
        sheetName: 'Sheet 5: Network & Dependencies',
        filterKey: 'ServerName = SRV-PROD-01',
        joinKeys: ['MACAddress', 'LocalAddress:Port'],
        upstream: ['IP Config & Active Sockets'],
        downstream: ['Ethernet NICs (NIC-0 / NIC-1)'],
      },
      traps: [
        {
          id: 'tr-ndis-1',
          title: 'Active Directory vs Public Profile Mismatch',
          severity: 'warning',
          detail: 'If NTP or DNS fails at boot, Windows falls back to Public Firewall profile and silently blocks WinRM :5985.',
          check: 'Verify Get-NetConnectionProfile shows NetworkCategory = DomainAuthenticated.',
        },
      ],
    },
  },

  // ================= LAYER 1 (PHYSICAL HARDWARE & REAR PORT PANEL) =================
  {
    id: 'win-hba',
    name: 'HBA Card (PCIe FC)',
    badge: 'WWNN 20:00..E6 · HBA-P1 / HBA-P2',
    iscsiBadge: 'FC Bypassed (iSCSI on NIC-1)',
    domain: 'storage',
    iconKey: 'disk',
    x: 366,
    y: 620,
    w: 178,
    h: 112,
    isHbaNode: true,
    dimInProtocol: 'iscsi',
    ports: [
      { id: 'HBA-P1', label: 'HBA-P1', kind: 'fc', speed: '16G', status: 'up' },
      { id: 'HBA-P2', label: 'HBA-P2', kind: 'fc', speed: '16G', status: 'up' },
    ],
    collectionBadge: 'Get-InitiatorPort',
    rawTag: '*-HBA_INFO.txt',
    trapTag: 'Normalize WWN Colons',
    inspection: {
      id: 'win-hba',
      name: 'Dual-Port PCIe Fibre Channel HBA (QLogic QLE2742)',
      subtitle: 'HBA-P1 (21:00:00:24:FF:31:D0:E6) · HBA-P2 (21:00:00:24:FF:31:D0:E7)',
      domain: 'storage',
      layerLabel: 'Layer 1 — Physical Rear Port Panel',
      whatItIs: {
        summary:
          'Dedicated PCIe Fibre Channel optical adapter card with card-level WWNN (20:00:00:24:FF:31:D0:E6) and two independent SFP+ optical ports (HBA-P1, HBA-P2) wired to air-gapped SAN Switch Fabrics.',
        attributes: ['Adapter Model, Driver & Firmware', 'Node WWN (WWNN) & Port WWNs (WWPN)', 'ConnectionType (FC/iSCSI/SAS)', 'Port Speed (16 Gbps) & Normalized State'],
        clientInsight: 'InfraOps: WWPN is the single most critical hardware key joining Server -> SAN Switch Zoning -> Storage Array Host Masking.',
        insightCategory: 'InfraOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'Initiator WWNs & IQN', cmd: 'Get-InitiatorPort | Select InstanceName, NodeAddress, PortAddress, ConnectionType, OperationalStatus', privilege: 'Local Administrator' },
          { label: 'WMI HBA Model & Firmware', cmd: 'Get-CimInstance -Namespace root\\wmi -ClassName MSFC_FCAdapterHBAAttributes', privilege: 'Local Administrator' },
        ],
        rawFilePattern: '*-HBA_INFO.txt & *-QLOGIC_INFO.txt',
        syntheticFileName: 'SRV-PROD-01-HBA_INFO.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-HBA_INFO.txt]
Model             : QLE2742 Dual Port FC Adapter
Driver / Firmware : 9.4.8.20 / 9.10.02
NodeAddress       : 20000024ff31d0e6
Port 1 PortAddress: 21000024ff31d0e6 (16 Gbps · Operational)
Port 2 PortAddress: 21000024ff31d0e7 (16 Gbps · Operational)`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'WWN Colon Normalization', expression: 'Insert ":" every 2 chars + UPPER()', example: '21000024ff31d0e6 -> 21:00:00:24:FF:31:D0:E6' },
          { name: 'State Normalization', expression: '"Operational"|"Link Up" -> "Online"; "Link Down"|"Offline" -> "Linkdown"', example: 'Operational -> Online' },
        ],
        normalizations: ['Always normalize bare 16-hex strings to colon-separated uppercase before joining against Brocade/Cisco nsshow.'],
      },
      reportAndJoins: {
        sheetNumber: 3,
        sheetName: 'Sheet 3: HBA & SAN Connectivity',
        filterKey: 'PortWWN = 21:00:00:24:FF:31:D0:E6',
        joinKeys: ['PortWWN / NodeWWN', 'ServerName'],
        upstream: ['MPIO Multipath Engine'],
        downstream: ['SAN-SW-A (Path A)', 'SAN-SW-B (Path B)'],
      },
      traps: [
        {
          id: 'tr-hba-1',
          title: 'Healthy HBA Light != Proven SAN Access',
          severity: 'critical',
          detail: 'Operational status only confirms optical link to the SAN Switch SFP—storage still fails if SAN Zoning or Array LUN Masking is missing.',
          check: 'Verify WWPN inside SAN Switch cfgactvshow and Storage Array Host Masking.',
        },
        {
          id: 'tr-hba-2',
          title: 'Blank WWPNs Due to Missing Admin Rights (Type B Error)',
          severity: 'critical',
          detail: 'root\\wmi MSFC_* classes deny standard users silently or throw Access Denied.',
          check: 'Run collection with Local Administrator privileges.',
        },
      ],
    },
  },
  {
    id: 'win-cpu-ram',
    name: 'CPU & RAM DIMMs',
    badge: '2S/16C/32T · 4x32G DDR4 (2667 MHz)',
    domain: 'compute',
    iconKey: 'cpu',
    x: 554,
    y: 620,
    w: 178,
    h: 112,
    collectionBadge: 'Win32_Processor/Memory',
    rawTag: '*-Memory.txt',
    trapTag: '3200 vs 2667 MHz',
    inspection: {
      id: 'win-cpu-ram',
      name: 'CPU Topology & Physical RAM DIMM Array',
      subtitle: '2 Sockets -> 16 Cores -> 32 Threads · 128 GiB DDR4 (Rated 3200 / Config 2667)',
      domain: 'compute',
      layerLabel: 'Layer 1 — Physical Hardware',
      whatItIs: {
        summary:
          '2 Intel Xeon Gold 6226R sockets (16 physical cores, 32 logical threads) paired with 4 x 32 GiB DDR4 RDIMMs (128 GiB total) across 8 SMBIOS memory slots.',
        attributes: ['Sockets, Physical Cores & Logical Threads', 'DIMM BankLabel, PartNumber & SMBIOSMemoryType (26=DDR4)', 'Rated Speed (3200 MHz) vs ConfiguredClockSpeed (2667 MHz)', 'Estimated Free Slots (8 - 4 = 4)'],
        clientInsight: 'FinOps & InfraOps: Microsoft licenses per Physical Core (16 cores); mixed DIMMs down-clocking from 3200 to 2667 MHz reveal subtle memory bottlenecks.',
        insightCategory: 'FinOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'CPU Sockets & Cores', cmd: 'Get-CimInstance Win32_Processor | Select SocketDesignation, Name, NumberOfCores, NumberOfLogicalProcessors', privilege: 'Standard' },
          { label: 'RAM DIMMs & Slot Array', cmd: 'Get-CimInstance Win32_PhysicalMemory ; Get-CimInstance Win32_PhysicalMemoryArray | Select MemoryDevices, MaxCapacity', privilege: 'Standard' },
        ],
        rawFilePattern: '*-Processor.txt & *-Memory.txt',
        syntheticFileName: 'SRV-PROD-01-Memory.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-Memory.txt]
BankLabel: A1 | Part: 36ASF4G72PZ | Capacity: 34359738368 (32 GiB) | SMBIOSMemoryType: 26 (DDR4) | Speed: 3200 | ConfiguredClockSpeed: 2667
[PhysicalMemoryArray]
MemoryDevices (Est. Slots): 8 | Installed DIMMs: 4 -> Est. Free Slots: 4`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'RAM GiB', expression: 'SUM(Capacity) / (1024^3)', example: '4 * 34359738368 / 1073741824 = 128.00 GiB' },
          { name: 'Estimated Free Slots', expression: 'MemoryDevices - COUNT(Win32_PhysicalMemory)', example: '8 - 4 = 4 Estimated Free Slots' },
        ],
        normalizations: ['Decode SMBIOSMemoryType (26=DDR4, 34=DDR5) and FormFactor (8=DIMM, 12=SODIMM).'],
      },
      reportAndJoins: {
        sheetNumber: 2,
        sheetName: 'Sheet 2: Compute (CPU & RAM)',
        filterKey: 'ServerName = SRV-PROD-01',
        joinKeys: ['CPU_ID', 'Core_ID', 'ServerName'],
        upstream: ['Microkernel & Virtual Memory'],
        downstream: ['Hardware Chassis'],
      },
      traps: [
        {
          id: 'tr-ram-1',
          title: 'Mixed DIMMs Down-Clock Speed & SMBIOS Slots Are Estimates',
          severity: 'warning',
          detail: '3200 MHz DIMMs down-clock to 2667 MHz when paired with slower DIMMs/CPUs, and MemoryDevices can miscount unpopulated riser slots.',
          check: 'Always report both Speed & ConfiguredClockSpeed and label free slots as Estimated.',
        },
      ],
    },
  },
  {
    id: 'win-hw-identity',
    name: 'Identity & UEFI Chassis',
    badge: 'Dell R740 · SN: 7X9K2M3',
    domain: 'compute',
    iconKey: 'windows',
    x: 742,
    y: 620,
    w: 178,
    h: 112,
    collectionBadge: 'Win32_BIOS + CSP',
    rawTag: '*-Serial_No.txt',
    trapTag: 'HypervisorPresent Trap',
    inspection: {
      id: 'win-hw-identity',
      name: 'Chassis Identity, UEFI BIOS & Hardware Serial/UUID',
      subtitle: 'Dell Inc. PowerEdge R740 · Serial 7X9K2M3 · BIOS 2.18.1',
      domain: 'compute',
      layerLabel: 'Layer 1 — Hardware & Firmware',
      whatItIs: {
        summary:
          'Hardware root identity combining Host FQDN, OEM Manufacturer/Model, SMBIOS Chassis Serial Number, and 128-bit System UUID to uniquely track the asset.',
        attributes: ['Manufacturer (Dell Inc.) & Model (PowerEdge R740)', 'BIOS SerialNumber (7X9K2M3) & System UUID', 'BIOS Version & ReleaseDate', 'HypervisorPresent Flag'],
        clientInsight: 'FinOps: Eliminates duplicate server counts and ties OS discovery straight to Dell/HPE vendor maintenance contracts.',
        insightCategory: 'FinOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'BIOS & Serial', cmd: 'Get-CimInstance Win32_BIOS ; wmic bios get serialnumber', privilege: 'Standard' },
          { label: 'System UUID & Model', cmd: 'Get-CimInstance Win32_ComputerSystemProduct ; Win32_ComputerSystem', privilege: 'Standard' },
        ],
        rawFilePattern: '*-SERVER_BRIEF.txt, *-Serial_No.txt, *-winmsd.txt',
        syntheticFileName: 'SRV-PROD-01-Serial_No.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-Serial_No.txt]
Manufacturer      : Dell Inc.
Model             : PowerEdge R740
SerialNumber      : 7X9K2M3
UUID              : 4C4C4544-0058-3910-804B-B7C04F324D33
SMBIOSBIOSVersion : 2.18.1 (ReleaseDate: 2023-08-14)
HypervisorPresent : False`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'Composite Server PK', expression: 'UPPER(FQDN) + "|" + TRIM(SerialNumber) + "|" + UUID', example: 'SRV-PROD-01.CORP.LOCAL|7X9K2M3|4C4C...' },
        ],
        normalizations: ['Verify Manufacturer + Model alongside HypervisorPresent before tagging Bare-Metal vs VM.'],
      },
      reportAndJoins: {
        sheetNumber: 1,
        sheetName: 'Sheet 1: Server General Info',
        filterKey: 'ServerName = SRV-PROD-01',
        joinKeys: ['FQDN + Serial + UUID'],
        upstream: ['Kernel & OS Executive'],
        downstream: ['Root CMDB Server Record'],
      },
      traps: [
        {
          id: 'tr-hw-1',
          title: 'HypervisorPresent = True on Bare-Metal Hyper-V Hosts',
          severity: 'critical',
          detail: 'Enabling Hyper-V on a physical Dell R740 flips HypervisorPresent to True—misclassifying bare-metal hosts as VMs if unchecked!',
          check: 'Always check Manufacturer/Model + SerialNumber + vmms service.',
        },
        {
          id: 'tr-hw-2',
          title: 'BIOS ReleaseDate != Official Hardware End-of-Support (EOS)',
          severity: 'warning',
          detail: 'Updating firmware makes BIOS ReleaseDate look recent even on 9-year-old chassis hardware.',
          check: 'Lookup Hardware EOS by Model + SerialNumber, never BIOS date.',
        },
      ],
    },
  },
  {
    id: 'win-nic',
    name: 'Ethernet NICs (10GbE)',
    badge: 'NIC-0 ..10:A1 · NIC-1 ..10:A2',
    iscsiBadge: 'NIC-1 + iSCSI IQN (TCP :3260)',
    domain: 'network',
    iconKey: 'nic',
    x: 930,
    y: 620,
    w: 178,
    h: 112,
    isNicNode: true,
    ports: [
      { id: 'NIC-0', label: 'NIC-0', kind: 'sfp', speed: '10G', status: 'up' },
      { id: 'NIC-1', label: 'NIC-1', kind: 'sfp', speed: '10G', status: 'up' },
    ],
    collectionBadge: 'Get-NetAdapter',
    rawTag: '*-ipconfig.txt',
    inspection: {
      id: 'win-nic',
      name: 'Dual Physical 10GbE Ethernet NICs',
      subtitle: 'NIC-0 (MAC 00:50:56:AA:10:A1) · NIC-1 (MAC 00:50:56:AA:10:A2 / iSCSI IQN)',
      domain: 'network',
      layerLabel: 'Layer 1 — Physical Rear Port Panel',
      whatItIs: {
        summary:
          'Dual 10GbE SFP+ Ethernet network adapters linking SRV-PROD-01 into TOR-SW-01. In iSCSI mode, NIC-1 initiates SCSI-over-IP (TCP 3260) frames on Storage VLAN 20.',
        attributes: ['Adapter Name & Description', 'Permanent MAC Address (00:50:56:AA:10:A1)', 'Link Status & Negotiated Speed (10 Gbps)', 'iSCSI Initiator IQN (iqn.1991-05.com.microsoft:srv-prod-01)'],
        clientInsight: 'InfraOps: MAC addresses tie logical server IPs physically into Top-of-Rack switch port VLANs and ARP tables.',
        insightCategory: 'InfraOps',
      },
      commandsAndRaw: {
        commands: [
          { label: 'Physical NIC Inventory', cmd: 'Get-NetAdapter -Physical | Select Name, InterfaceDescription, MacAddress, Status, LinkSpeed', privilege: 'Standard' },
          { label: 'iSCSI Initiator IQN', cmd: '(Get-InitiatorPort | Where ConnectionType -eq "iSCSI").NodeAddress', privilege: 'Local Admin' },
        ],
        rawFilePattern: '*-ipconfig.txt',
        syntheticFileName: 'SRV-PROD-01-NetAdapter.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-NetAdapter.txt]
Name   InterfaceDescription              MacAddress         Status  LinkSpeed
----   --------------------              ----------         ------  ---------
NIC-0  Broadcom NetXtreme E-Series #1    00-50-56-AA-10-A1  Up      10 Gbps
NIC-1  Broadcom NetXtreme E-Series #2    00-50-56-AA-10-A2  Up      10 Gbps`,
      },
      parsingAndFormulas: {
        formulas: [
          { name: 'MAC Normalization', expression: 'Replace "-" with ":" + UPPER()', example: '00-50-56-AA-10-A1 -> 00:50:56:AA:10:A1' },
        ],
        normalizations: ['Exclude Loopback, Bluetooth, and TAP-Windows virtual adapters when counting physical uplinks.'],
      },
      reportAndJoins: {
        sheetNumber: 5,
        sheetName: 'Sheet 5: Network & Dependencies',
        filterKey: 'MACAddress = 00:50:56:AA:10:A1',
        joinKeys: ['MACAddress', 'ServerName'],
        upstream: ['NDIS & TCP/IP Stack'],
        downstream: ['TOR-SW-01 (VLAN 10 / VLAN 20)'],
      },
      traps: [
        {
          id: 'tr-nic-1',
          title: 'Disconnected Virtual/iDRAC Adapters Inflate NIC Counts',
          severity: 'warning',
          detail: 'Win32_NetworkAdapter returns disabled/virtual miniports and iDRAC USB NICs unless filtered by PhysicalAdapter=True.',
          check: 'Use Get-NetAdapter -Physical or PhysicalAdapter=True.',
        },
      ],
    },
  },

  // ================= LEFT ZONE: EXTERNAL SAN INFRASTRUCTURE =================
  {
    id: 'ext-san-sw-a',
    name: 'SAN Switch Fabric A',
    badge: 'SAN-SW-A · Zone: ...D0:E6 -> CtA',
    domain: 'storage',
    iconKey: 'san-switch',
    x: 38,
    y: 80,
    w: 266,
    h: 118,
    dimInProtocol: 'iscsi',
    ports: [{ id: 'sw-a-f4', label: 'F-Port 04', kind: 'fc', speed: '16G', status: 'up' }],
    collectionBadge: 'nsshow + cfgactvshow',
    rawTag: 'fabA_zones.txt',
    inspection: makeExternalInspection({
      id: 'ext-san-sw-a',
      name: 'SAN Switch Fabric A (SAN-SW-A)',
      subtitle: 'Fibre Channel Switch · Active Zone: Z_SRV01_HBA1_ARRAY_CTA',
      domain: 'storage',
      whatItIs: {
        summary: 'Air-gapped Fabric A Fibre Channel switch linking HBA-P1 to Storage Array Controller A via hardware WWPN zoning.',
        attributes: ['Switch WWN & Domain ID', 'F-Port 04 (Logged-in Initiator 21:00:00:24:FF:31:D0:E6)', 'Active Zoneset Membership'],
        clientInsight: 'InfraOps: Confirms Fabric A optical light AND hardware zoning isolation.',
        insightCategory: 'InfraOps',
      },
      commandsAndRaw: {
        commands: [{ label: 'Switch & Zoning', cmd: 'switchshow ; nsshow ; cfgactvshow', privilege: 'SAN Admin SSH' }],
        rawFilePattern: '*-fabA_zones.txt',
        syntheticFileName: 'SAN-SW-A-cfgactvshow.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SAN-SW-A-cfgactvshow.txt]
zone: Z_SRV01_HBA1_ARRAY_CTA
  21:00:00:24:ff:31:d0:e6  (SRV-PROD-01 HBA-P1)
  50:06:01:60:44:e0:11:00  (ARRAY-01 CtA-FC0)`,
      },
      parsingAndFormulas: {
        formulas: [{ name: 'Zoning Match', expression: 'Initiator_WWPN == Server.PortWWN', example: '21:00:00:24:FF:31:D0:E6 Matched' }],
        normalizations: ['Always check cfgactvshow (effective active zoneset), never defined cfgshow alone.'],
      },
      reportAndJoins: {
        sheetNumber: 3,
        sheetName: 'Sheet 3: HBA & SAN Connectivity',
        filterKey: 'PortWWN = 21:00:00:24:FF:31:D0:E6',
        joinKeys: ['PortWWN', 'Target WWN'],
        upstream: ['HBA-P1 (SRV-PROD-01)'],
        downstream: ['Storage Array Controller A (CtA)'],
      },
      traps: [
        {
          id: 'tr-sana',
          title: 'Air-Gapped Fabric Rule',
          severity: 'critical',
          detail: 'Fabric A never merges with Fabric B. Collecting only SAN-SW-A makes redundant hosts look single-pathed.',
          check: 'Verify both SAN-SW-A and SAN-SW-B outputs exist.',
        },
      ],
    }),
  },
  {
    id: 'ext-san-sw-b',
    name: 'SAN Switch Fabric B',
    badge: 'SAN-SW-B · Zone: ...D0:E7 -> CtB',
    domain: 'storage',
    iconKey: 'san-switch',
    x: 38,
    y: 230,
    w: 266,
    h: 118,
    dimInProtocol: 'iscsi',
    ports: [{ id: 'sw-b-f4', label: 'F-Port 04', kind: 'fc', speed: '16G', status: 'up' }],
    collectionBadge: 'nsshow + cfgactvshow',
    rawTag: 'fabB_zones.txt',
    inspection: makeExternalInspection({
      id: 'ext-san-sw-b',
      name: 'SAN Switch Fabric B (SAN-SW-B)',
      subtitle: 'Fibre Channel Switch · Active Zone: Z_SRV01_HBA2_ARRAY_CTB',
      domain: 'storage',
      whatItIs: {
        summary: 'Independent redundant Fabric B switch pairing HBA-P2 directly with Storage Array Controller B so Fabric A outages stay non-disruptive.',
        attributes: ['Switch WWN', 'F-Port 04 (Initiator 21:00:00:24:FF:31:D0:E7)', 'Active Zone Members'],
        clientInsight: 'InfraOps: Second half of enterprise N+1 SAN multipath redundancy.',
        insightCategory: 'InfraOps',
      },
      commandsAndRaw: {
        commands: [{ label: 'Fabric B Zoning', cmd: 'switchshow ; nsshow ; cfgactvshow', privilege: 'SAN Admin SSH' }],
        rawFilePattern: '*-fabB_zones.txt',
        syntheticFileName: 'SAN-SW-B-cfgactvshow.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: SAN-SW-B-cfgactvshow.txt]
zone: Z_SRV01_HBA2_ARRAY_CTB
  21:00:00:24:ff:31:d0:e7  (SRV-PROD-01 HBA-P2)
  50:06:01:60:44:e0:11:01  (ARRAY-01 CtB-FC0)`,
      },
      parsingAndFormulas: {
        formulas: [{ name: 'Path B Correlation', expression: 'Initiator_WWPN == Server.Port2_WWPN', example: '21:00:00:24:FF:31:D0:E7 Matched' }],
        normalizations: ['Colon-lowercase or uppercase normalized cleanly.'],
      },
      reportAndJoins: {
        sheetNumber: 3,
        sheetName: 'Sheet 3: HBA & SAN Connectivity',
        filterKey: 'PortWWN = 21:00:00:24:FF:31:D0:E7',
        joinKeys: ['PortWWN', 'Target WWN'],
        upstream: ['HBA-P2 (SRV-PROD-01)'],
        downstream: ['Storage Array Controller B (CtB)'],
      },
      traps: [
        {
          id: 'tr-sanb',
          title: 'Single-Path Degradation During Path A Cut',
          severity: 'warning',
          detail: 'When Fabric A fails, Fabric B carries 100% of I/O—running degraded until Path A SFP/cable is replaced.',
          check: 'Ensure mpclaim -s -d shows 2 active paths.',
        },
      ],
    }),
  },
  {
    id: 'ext-storage-array',
    name: 'Storage Array (CtA / CtB)',
    badge: 'LUN 104 Masking · FC & iSCSI :3260',
    domain: 'storage',
    iconKey: 'san-array',
    x: 38,
    y: 396,
    w: 266,
    h: 146,
    ports: [
      { id: 'arr-fc', label: 'CtA/B FC', kind: 'fc', speed: '32G', status: 'up' },
      { id: 'arr-iscsi', label: 'iSCSI:3260', kind: 'sfp', speed: '25G', status: 'up' },
    ],
    collectionBadge: 'Array REST / CLI',
    rawTag: 'array_masking.json',
    inspection: makeExternalInspection({
      id: 'ext-storage-array',
      name: 'Enterprise Storage Array (CtA / CtB + LUN Masking)',
      subtitle: 'Presents LUN 104 (2,000 GiB) to SRV-PROD-01 WWPNs / iSCSI IQN',
      domain: 'storage',
      whatItIs: {
        summary: 'Dual active controllers enforcing LUN Masking (Host Access Control) before mapping Volume LUN 104 down to underlying NVMe RAID SSDs.',
        attributes: ['Controller A / B Target WWPNs & iSCSI Portals', 'Host Masking Entry (SRV-PROD-01 -> LUN 104)', 'NAA Serial: 6006016044E01100A1B2C3D400000104'],
        clientInsight: 'FinOps & InfraOps: Authoritative array-side record proving how much SAN capacity is masked to SRV-PROD-01.',
        insightCategory: 'FinOps',
      },
      commandsAndRaw: {
        commands: [{ label: 'LUN Masking Query', cmd: 'GET /api/connections?host=SRV-PROD-01 ; GET /api/volumes/LUN_104', privilege: 'Storage Read-Only REST Token' }],
        rawFilePattern: '*-array_masking.json',
        syntheticFileName: 'ARRAY-01-connections.json',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: ARRAY-01-connections.json]
{
  "host": "SRV-PROD-01",
  "lun": 104,
  "volume": "VOL_SQL_DATA_01",
  "naa_id": "6006016044E01100A1B2C3D400000104",
  "size_bytes": 2147483648000
}`,
      },
      parsingAndFormulas: {
        formulas: [{ name: 'NAA Join', expression: 'Array.naa_id == Windows.GetDisk.UniqueId', example: 'LUN 104 <-> PHYSICALDRIVE2' }],
        normalizations: ['Verify GiB vs GB units when reconciling Array LUN sizes against Windows PHYSICALDRIVE2.'],
      },
      reportAndJoins: {
        sheetNumber: 4,
        sheetName: 'Sheet 4: Storage & Disks',
        filterKey: 'UniqueId / NAA = 6006...0104',
        joinKeys: ['PortWWN', 'NAA_ID / LUN 104'],
        upstream: ['SAN-SW-A / B (FC)', 'TOR-SW-01 VLAN 20 (iSCSI)'],
        downstream: ['RAID Pool SSDs (LUN 104)'],
      },
      traps: [
        {
          id: 'tr-arr-1',
          title: 'Binary GiB vs Decimal TB Array Discrepancy',
          severity: 'warning',
          detail: 'Arrays often display Base-10 TB while Windows Get-Disk converts by 1024^3 (GiB/TiB).',
          check: 'Compare exact byte integers before reporting mismatches.',
        },
      ],
    }),
  },
  {
    id: 'ext-raid-ssds',
    name: 'RAID SSD Pool (LUN 104)',
    badge: '2,000 GiB Thin · NVMe RAID-6',
    domain: 'storage',
    iconKey: 'disk',
    x: 38,
    y: 578,
    w: 266,
    h: 136,
    collectionBadge: 'Pool Telemetry',
    rawTag: 'array_pools.json',
    inspection: makeExternalInspection({
      id: 'ext-raid-ssds',
      name: 'RAID Pool & Physical NVMe SSDs (LUN 104)',
      subtitle: 'RAID-6 (22+2) · 4.8:1 Data Reduction · Backing PHYSICALDRIVE2',
      domain: 'storage',
      whatItIs: {
        summary: 'Physical NVMe SSD drive tier storing the actual deduplicated and compressed blocks for LUN 104 (mounted inside Windows as PHYSICALDRIVE2 -> E:\\ + E:\\SQLData\\).',
        attributes: ['Pool Name & RAID Level (RAID-6)', 'Data Reduction Ratio (4.8:1)', 'Effective Free Pool TiB'],
        clientInsight: 'FinOps: Explains why 2,000 GiB provisioned to SQL Server consumes far less physical SSD media after dedup/compression.',
        insightCategory: 'FinOps',
      },
      commandsAndRaw: {
        commands: [{ label: 'Pool Space Query', cmd: 'GET /api/arrays?space=true', privilege: 'Storage REST Token' }],
        rawFilePattern: '*-array_pools.json',
        syntheticFileName: 'ARRAY-01-pools.json',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: ARRAY-01-pools.json]
{ "pool": "NVME_POOL_01", "raid": "RAID-6", "drr": 4.8, "lun_104_provisioned_gib": 2000 }`,
      },
      parsingAndFormulas: {
        formulas: [{ name: 'Effective Physical Consumed', expression: 'Provisioned_GiB / Data_Reduction_Ratio', example: '2000 / 4.8 = 416.7 GiB Physical' }],
        normalizations: ['Never mix Raw Drive TB, Pool Usable TiB, and Thin Effective TiB in one column.'],
      },
      reportAndJoins: {
        sheetNumber: 4,
        sheetName: 'Sheet 4: Storage & Disks',
        filterKey: 'LUN 104',
        joinKeys: ['LUN 104', 'NAA ID'],
        upstream: ['Storage Array (CtA / CtB)'],
        downstream: ['Terminal Physical Media'],
      },
      traps: [
        {
          id: 'tr-raid-1',
          title: 'Thin Overcommit Risk',
          severity: 'warning',
          detail: 'Multiple thin LUNs can sum higher than the underlying physical SSD pool; monitor pool physical utilization separately.',
          check: 'Track Pool Physical Used % alongside Volume Provisioned GiB.',
        },
      ],
    }),
  },

  // ================= RIGHT ZONE: COLLECTOR, AD, TOR SWITCH & FIREWALL =================
  {
    id: 'ext-collector',
    name: 'Data Collector Node',
    badge: 'WinRM -> Raw .txt -> Parser -> Report',
    domain: 'identity',
    iconKey: 'storage-node',
    x: 1164,
    y: 80,
    w: 258,
    h: 126,
    ports: [{ id: 'col-w', label: 'WinRM:5985', kind: 'rj45', speed: '10G', status: 'up' }],
    collectionBadge: 'Orchestrator Host',
    rawTag: '14 Raw Artifacts',
    inspection: makeExternalInspection({
      id: 'ext-collector',
      name: 'IT Data Collection Host & Processing Pipeline',
      subtitle: 'Auth -> WinRM Script -> Raw .txt/.htm -> Upload Check -> Parser -> DB -> 8-Sheet Report',
      domain: 'identity',
      whatItIs: {
        summary:
          'Agentless orchestration node that authenticates to SRV-PROD-01 over WinRM (5985/5986), captures raw text/HTML outputs, verifies file counts, parses normalized schemas into SQL, and builds the 8-sheet workbook.',
        attributes: ['11-Step Forward Collection Pipeline', '5-Step Reverse Troubleshooting Flow', 'Raw Log Integrity Check (Size > 0, Count = 14)'],
        clientInsight: 'InfraOps: Disciplined raw artifact archiving lets engineers solve 90% of report bugs (Types C/D) without bothering the client for re-collection.',
        insightCategory: 'InfraOps',
      },
      commandsAndRaw: {
        commands: [{ label: 'Collector Bundle Verification', cmd: 'Get-ChildItem .\\uploads\\SRV-PROD-01\\ | Select Name, Length, LastWriteTime', privilege: 'Collector Operator' }],
        rawFilePattern: 'SRV-PROD-01-*.txt / *.htm',
        syntheticFileName: 'collector_manifest.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: collector_manifest.txt]
Server: SRV-PROD-01.corp.local | Files: 14/14 Verified | Parser Status: OK (0 drops) | DB Load: Complete`,
      },
      parsingAndFormulas: {
        formulas: [{ name: 'Completeness SLA', expression: 'Files_Uploaded / Expected_Files_Per_OS', example: '14 / 14 = 100%' }],
        normalizations: ['Follow Reverse Troubleshooting Flow (Report -> DB -> Parser -> Raw -> Command) on every bug ticket.'],
      },
      reportAndJoins: {
        sheetNumber: 1,
        sheetName: 'All 8 Windows Server Sheets',
        filterKey: 'ServerName = SRV-PROD-01',
        joinKeys: ['FQDN', 'Collection_TS'],
        upstream: ['Client RFP & Auth Scope'],
        downstream: ['Collection Interface (WinRM :5985)'],
      },
      traps: [
        {
          id: 'tr-col-1',
          title: 'Never Blame the Script First When Debugging Reports',
          severity: 'critical',
          detail: 'Most unit/math/regex bugs happen in Report or Parser (Types C/D). Always trace backward from Report -> DB -> Parser -> Raw first!',
          check: 'Open Sub-View 3C: Reverse Troubleshooter to practice.',
        },
      ],
    }),
  },
  {
    id: 'ext-ad-dc',
    name: 'Active Directory DC (AD-DC-01)',
    badge: 'Kerberos TCP/88 · NTP UDP/123',
    domain: 'identity',
    iconKey: 'ad-dc',
    x: 1164,
    y: 246,
    w: 258,
    h: 126,
    ports: [
      { id: 'ad-k88', label: 'Kerb:88', kind: 'rj45', speed: '10G', status: 'up' },
      { id: 'ad-n123', label: 'NTP:123', kind: 'rj45', speed: '10G', status: 'up' },
    ],
    collectionBadge: 'AD DS / NTP Source',
    rawTag: '*-Net_User.txt',
    inspection: makeExternalInspection({
      id: 'ext-ad-dc',
      name: 'Active Directory Domain Controller (AD-DC-01.corp.local)',
      subtitle: 'Kerberos TGT :88 · DNS :53 · Authoritative NTP Clock :123 (<5 min rule)',
      domain: 'identity',
      whatItIs: {
        summary:
          'Authoritative identity and time source for corp.local. Issues Kerberos tickets for domain logins and WinRM sessions, strictly requiring <5 minutes NTP clock skew.',
        attributes: ['Kerberos Authentication (:88)', 'PDC Emulator NTP (:123)', 'Domain Security Groups (CORP\\SQL_Admins)'],
        clientInsight: 'SecOps: Query AD Users/Groups cleanly on Domain Controllers only—never unscoped from member servers.',
        insightCategory: 'SecOps',
      },
      commandsAndRaw: {
        commands: [{ label: 'DC Auth & Time Verification', cmd: 'nltest /dsgetdc:corp.local ; w32tm /monitor', privilege: 'Domain User / Admin' }],
        rawFilePattern: 'AD-DC-01-AD_Inventory.json',
        syntheticFileName: 'AD-DC-01-w32tm.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: w32tm /monitor]
AD-DC-01.corp.local[10.24.16.10:123]: ICMP: 1ms | NTP: +0.0041200s offset from PDC`,
      },
      parsingAndFormulas: {
        formulas: [{ name: 'Drift Alert', expression: 'ABS(NTP_Offset_Sec) > 300 -> CRITICAL', example: '0.004s <= 300s (Healthy)' }],
        normalizations: ['Tag CORP\\* principals as PrincipalSource = ActiveDirectory.'],
      },
      reportAndJoins: {
        sheetNumber: 7,
        sheetName: 'Sheet 7: Users & Groups',
        filterKey: 'Domain = corp.local',
        joinKeys: ['User_ID', 'Group_ID'],
        upstream: ['lsass.exe (Layer 4)', 'w32tm NTP (Layer 3)'],
        downstream: ['Domain Policy Database'],
      },
      traps: [
        {
          id: 'tr-ad-1',
          title: '5-Minute Kerberos NTP Cutoff',
          severity: 'critical',
          detail: 'Clock skew exceeding 300 seconds invalidates Kerberos tickets and blocks remote WinRM collection.',
          check: 'Verify w32tm /query /status offset < 5 min.',
        },
      ],
    }),
  },
  {
    id: 'ext-tor-sw',
    name: 'TOR L2 Switch (TOR-SW-01)',
    badge: 'VLAN 10 Prod · VLAN 20 iSCSI',
    domain: 'network',
    iconKey: 'tor-switch',
    x: 1164,
    y: 416,
    w: 258,
    h: 136,
    ports: [
      { id: 'tor-10', label: 'VLAN10', kind: 'sfp', speed: '10G', status: 'up' },
      { id: 'tor-20', label: 'VLAN20', kind: 'sfp', speed: '10G', status: 'up' },
    ],
    collectionBadge: 'MAC + LLDP + VLAN',
    rawTag: 'tor_mac_vlan.txt',
    inspection: makeExternalInspection({
      id: 'ext-tor-sw',
      name: 'Top-of-Rack L2 Ethernet Switch (TOR-SW-01)',
      subtitle: 'Access/Trunk Ports · MAC Table · VLAN 10 (LAN) & VLAN 20 (iSCSI Storage)',
      domain: 'network',
      whatItIs: {
        summary:
          'Layer-2 rack switch terminating NIC-0/NIC-1 copper/fiber uplinks. Isolates production application LAN (VLAN 10) from non-routed iSCSI Storage traffic (VLAN 20).',
        attributes: ['Switch Port <-> MAC Address Table', 'VLAN IDs (10 Prod / 20 iSCSI)', 'LLDP Chassis Neighbors'],
        clientInsight: 'InfraOps: Cross-joins Windows NIC MACs directly to physical switch ports and VLAN policies.',
        insightCategory: 'InfraOps',
      },
      commandsAndRaw: {
        commands: [{ label: 'Switch MAC & VLAN Table', cmd: 'show mac address-table ; show vlan brief ; show lldp neighbors', privilege: 'Network Admin SSH' }],
        rawFilePattern: '*-tor_mac_vlan.txt',
        syntheticFileName: 'TOR-SW-01-mac.txt',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: TOR-SW-01-mac.txt]
VLAN 10 | 00:50:56:AA:10:A1 | Te1/0/1 -> SRV-PROD-01 NIC-0
VLAN 20 | 00:50:56:AA:10:A2 | Te1/0/2 -> SRV-PROD-01 NIC-1 (iSCSI Jumbo MTU 9000)`,
      },
      parsingAndFormulas: {
        formulas: [{ name: 'Switch-to-NIC Join', expression: 'Switch.MAC == Windows.NIC.MACAddress', example: '00:50:56:AA:10:A1 -> Te1/0/1' }],
        normalizations: ['Verify Jumbo MTU 9000 end-to-end when VLAN 20 carries iSCSI traffic.'],
      },
      reportAndJoins: {
        sheetNumber: 5,
        sheetName: 'Sheet 5: Network & Dependencies',
        filterKey: 'MACAddress = 00:50:56:AA:10:A1',
        joinKeys: ['MACAddress', 'VLAN_ID'],
        upstream: ['Ethernet NICs (NIC-0 / NIC-1)'],
        downstream: ['Corporate Firewall (LAN)', 'Storage Array iSCSI (VLAN 20)'],
      },
      traps: [
        {
          id: 'tr-tor-1',
          title: 'MTU 1500 vs 9000 Fragmentation on iSCSI VLAN 20',
          severity: 'warning',
          detail: 'Configuring Jumbo Frames on NIC-1 while leaving TOR-SW-01 at 1500 drops iSCSI block frames.',
          check: 'Verify switch port MTU matches NIC MTU.',
        },
      ],
    }),
  },
  {
    id: 'ext-firewall',
    name: 'Corporate Firewall',
    badge: 'ACL Boundary · Permits :443, Blocks :1433',
    domain: 'network',
    iconKey: 'firewall',
    x: 1164,
    y: 590,
    w: 258,
    h: 124,
    ports: [{ id: 'fw-acl', label: 'ACL Gate', kind: 'sfp', speed: '40G', status: 'up' }],
    collectionBadge: 'ACL Policy API',
    rawTag: 'fw_policies.json',
    inspection: makeExternalInspection({
      id: 'ext-firewall',
      name: 'Corporate Perimeter Firewall (ACL Boundary)',
      subtitle: 'Stateful Policy Enforcement · ALLOW :443 External -> IIS · DENY :1433 Direct SQL',
      domain: 'network',
      whatItIs: {
        summary:
          'Perimeter security appliance controlling inbound/outbound flows. Demonstrates why TCP 1433 LISTENING inside Windows netstat is NOT externally reachable from outside the DC.',
        attributes: ['Security Zones (External -> DMZ/Prod)', 'Permit/Deny ACLs by Port', 'NAT Translations'],
        clientInsight: 'SecOps: Prevents false vulnerability claims by pairing OS netstat findings with real perimeter ACL rules.',
        insightCategory: 'SecOps',
      },
      commandsAndRaw: {
        commands: [{ label: 'Firewall Policy Export', cmd: 'GET /api/policies?dst=10.24.16.42', privilege: 'SecOps Read-Only API' }],
        rawFilePattern: '*-fw_policies.json',
        syntheticFileName: 'FW-CORP-01-acl.json',
        syntheticRawSnippet: `[SYNTHETIC SAMPLE: FW-CORP-01-acl.json]
Policy #102: ALLOW External -> 10.24.16.42 TCP/443 (HTTPS)
Policy #999: DENY  External -> 10.24.16.42 TCP/1433 (SQL Blocked Externally)`,
      },
      parsingAndFormulas: {
        formulas: [{ name: 'External Exposure', expression: 'OS_Listening AND HostFW_Allow AND PerimeterFW_Allow', example: ':443 Exposed | :1433 Protected' }],
        normalizations: ['Differentiate internal VLAN-local exposure from WAN internet exposure.'],
      },
      reportAndJoins: {
        sheetNumber: 5,
        sheetName: 'Sheet 5: Network & Dependencies',
        filterKey: 'IP = 10.24.16.42',
        joinKeys: ['IP:Port'],
        upstream: ['TOR-SW-01'],
        downstream: ['External Client Users'],
      },
      traps: [
        {
          id: 'tr-fw-1',
          title: 'OS LISTENING Port != Exposed to Internet',
          severity: 'warning',
          detail: 'Auditors often panic seeing 0.0.0.0:1433 LISTENING in netstat—always check Host & Corporate Firewall ACLs.',
          check: 'Cross-check Sheet 5 against Firewall ACL exports.',
        },
      ],
    }),
  },
];

// Generic link inspector helper
function makeLinkInspection(
  id: string,
  name: string,
  domain: WinNode5TabData['domain'],
  summary: string,
  cmd: string,
  rawFile: string,
  snippet: string,
  joinKeys: string[],
  sheetNumber: number,
  sheetName: string
): WinNode5TabData {
  return {
    id,
    name,
    subtitle: 'Active Data Link · Click to simulate Link Down or inspect Join Key',
    domain,
    whatItIs: {
      summary,
      attributes: ['Source -> Destination Path', 'Protocol & Port / Speed', 'Redundancy Behavior'],
      clientInsight: 'InfraOps: Understanding each hop lets engineers correlate logs across OS, SAN, Network, and Storage.',
      insightCategory: 'InfraOps',
    },
    commandsAndRaw: {
      commands: [{ label: 'Verify Link & Telemetry', cmd, privilege: 'Local / Fabric Admin' }],
      rawFilePattern: rawFile,
      syntheticFileName: rawFile,
      syntheticRawSnippet: snippet,
    },
    parsingAndFormulas: {
      formulas: [{ name: 'Join Key', expression: joinKeys.join(' + '), example: joinKeys[0] }],
      normalizations: ['Normalize WWN/MAC formats before joining across devices.'],
    },
    reportAndJoins: {
      sheetNumber,
      sheetName,
      filterKey: 'ServerName = SRV-PROD-01',
      joinKeys,
      upstream: [name.split('->')[0]?.trim() ?? name],
      downstream: [name.split('->')[1]?.trim() ?? name],
    },
    traps: [
      {
        id: `${id}-trap`,
        title: 'Verify Link State End-to-End',
        severity: 'warning',
        detail: 'A link up on one side does not guarantee end-to-end delivery without switch zoning/VLAN alignment.',
        check: 'Validate both endpoints in their respective sheets.',
      },
    ],
  };
}

export const WIN_ARCH_LINKS: WinArchLink[] = [
  // Storage Write Spine inside Server
  {
    id: 'wl-apps-vol',
    fromId: 'win-apps',
    toId: 'win-volumes',
    fromSide: 'bottom',
    toSide: 'top',
    label: 'SQL File I/O (E:\\SQLData)',
    protocolMode: 'always',
    flowCategory: 'storage',
    inspection: makeLinkInspection(
      'wl-apps-vol',
      'Applications -> Logical Volumes',
      'storage',
      'SQL Server writes transactional database pages directly to NTFS mount point E:\\SQLData\\.',
      'Get-CimInstance Win32_Volume | Select Name, Capacity, FreeSpace',
      'SRV-PROD-01-DSKPART_VOLS.txt',
      '[SYNTHETIC SAMPLE] E:\\SQLData\\ | NTFS | 1500 GB',
      ['DriveLetter / MountPath'],
      4,
      'Sheet 4: Storage & Disks'
    ),
  },
  {
    id: 'wl-vol-pdisk',
    fromId: 'win-volumes',
    toId: 'win-pdisks',
    fromSide: 'bottom',
    toSide: 'top',
    label: 'Partition -> PHYSICALDRIVE2',
    protocolMode: 'always',
    flowCategory: 'storage',
    inspection: makeLinkInspection(
      'wl-vol-pdisk',
      'Logical Volumes -> Physical Block Disks',
      'storage',
      'Translates NTFS filesystem blocks down to raw GPT sectors on \\\\.\\PHYSICALDRIVE2.',
      'Get-Partition -DiskNumber 2',
      'SRV-PROD-01-PHYSICAL_DISKS.HTM',
      '[SYNTHETIC SAMPLE] Disk 2 -> Partition 1 (E:\\) + Partition 2 (E:\\SQLData)',
      ['DiskNumber', 'DeviceID'],
      4,
      'Sheet 4: Storage & Disks'
    ),
  },
  {
    id: 'wl-pdisk-mpio',
    fromId: 'win-pdisks',
    toId: 'win-mpio',
    fromSide: 'left',
    toSide: 'right',
    label: 'MPIO Multi-Path Abstraction',
    protocolMode: 'always',
    flowCategory: 'storage',
    inspection: makeLinkInspection(
      'wl-pdisk-mpio',
      'Physical Block Disk -> MPIO Multipath Engine',
      'storage',
      'MPIO DSM merges dual SAN paths into a single PHYSICALDRIVE2 object.',
      'mpclaim -s -d',
      'SRV-PROD-01-MPIO_DISK_INFO.txt',
      '[SYNTHETIC SAMPLE] MPIO Disk0 -> Disk 2 (Round Robin · 2 Paths)',
      ['DeviceID', 'PortWWN'],
      3,
      'Sheet 3: HBA & SAN Connectivity'
    ),
  },
  {
    id: 'wl-mpio-hba',
    fromId: 'win-mpio',
    toId: 'win-hba',
    fromSide: 'bottom',
    toSide: 'top',
    label: 'Dual-Path SCSI (Round Robin)',
    protocolMode: 'fc',
    flowCategory: 'storage',
    inspection: makeLinkInspection(
      'wl-mpio-hba',
      'MPIO -> Dual-Port FC HBA',
      'storage',
      'Round Robin balances SCSI blocks across HBA-P1 (Path A) and HBA-P2 (Path B).',
      'Get-InitiatorPort ; mpclaim -s -d',
      'SRV-PROD-01-HBA_INFO.txt',
      '[SYNTHETIC SAMPLE] Path A -> HBA-P1 | Path B -> HBA-P2',
      ['PortWWN / NodeWWN'],
      3,
      'Sheet 3: HBA & SAN Connectivity'
    ),
  },
  {
    id: 'wl-mpio-ndis-iscsi',
    fromId: 'win-mpio',
    toId: 'win-ndis',
    fromSide: 'bottom',
    toSide: 'top',
    label: 'iSCSI Encapsulation -> TCP/3260',
    protocolMode: 'iscsi',
    flowCategory: 'storage',
    curveOffset: -24,
    inspection: makeLinkInspection(
      'wl-mpio-ndis-iscsi',
      'MPIO -> iSCSI over TCP/IP (Port 3260)',
      'storage',
      'In iSCSI mode, MPIO passes SCSI CDBs to the Windows iSCSI Initiator over tcpip.sys TCP port 3260.',
      'Get-IscsiSession',
      'SRV-PROD-01-iSCSI.txt',
      '[SYNTHETIC SAMPLE] iSCSI Initiator -> TCP/3260 -> NIC-1',
      ['Initiator IQN', 'Target IP:3260'],
      3,
      'Sheet 3: HBA & SAN Connectivity'
    ),
  },

  // External Optical FC Cables (Cuttable for Failure Simulation!)
  {
    id: 'wl-hba-sana',
    fromId: 'win-hba',
    toId: 'ext-san-sw-a',
    fromSide: 'left',
    toSide: 'right',
    label: 'Path A · 16G FC SCSI (HBA-P1)',
    protocolMode: 'fc',
    flowCategory: 'storage',
    bidirectional: true,
    cuttable: true,
    hbaPath: 'A',
    curveOffset: -18,
    inspection: makeLinkInspection(
      'wl-hba-sana',
      'HBA-P1 -> SAN-SW-A (Path A Optical FC)',
      'storage',
      'Primary 16 Gbps optical Fibre Channel uplink from HBA Port 1 (21:00:00:24:FF:31:D0:E6) into SAN Switch Fabric A.',
      'Get-InitiatorPort ; switchshow',
      'SRV-PROD-01-HBA_INFO.txt',
      '[SYNTHETIC SAMPLE] HBA-P1 21:00:00:24:FF:31:D0:E6 <-> SAN-SW-A F-Port 04 (16 Gbps)',
      ['PortWWN: 21:00:00:24:FF:31:D0:E6'],
      3,
      'Sheet 3: HBA & SAN Connectivity'
    ),
  },
  {
    id: 'wl-hba-sanb',
    fromId: 'win-hba',
    toId: 'ext-san-sw-b',
    fromSide: 'left',
    toSide: 'right',
    label: 'Path B · 16G FC SCSI (HBA-P2)',
    protocolMode: 'fc',
    flowCategory: 'storage',
    bidirectional: true,
    cuttable: true,
    hbaPath: 'B',
    curveOffset: 14,
    inspection: makeLinkInspection(
      'wl-hba-sanb',
      'HBA-P2 -> SAN-SW-B (Path B Optical FC)',
      'storage',
      'Redundant 16 Gbps optical Fibre Channel uplink from HBA Port 2 (21:00:00:24:FF:31:D0:E7) into SAN Switch Fabric B.',
      'Get-InitiatorPort ; switchshow',
      'SRV-PROD-01-HBA_INFO.txt',
      '[SYNTHETIC SAMPLE] HBA-P2 21:00:00:24:FF:31:D0:E7 <-> SAN-SW-B F-Port 04 (16 Gbps)',
      ['PortWWN: 21:00:00:24:FF:31:D0:E7'],
      3,
      'Sheet 3: HBA & SAN Connectivity'
    ),
  },
  {
    id: 'wl-sana-arr',
    fromId: 'ext-san-sw-a',
    toId: 'ext-storage-array',
    fromSide: 'bottom',
    toSide: 'top',
    label: 'Zone -> Array CtA',
    protocolMode: 'fc',
    flowCategory: 'storage',
    bidirectional: true,
    curveOffset: -42,
    inspection: makeLinkInspection(
      'wl-sana-arr',
      'SAN-SW-A -> Storage Array CtA',
      'storage',
      'Hardware-zoned optical trunk delivering Fabric A SCSI frames into Array Controller A.',
      'cfgactvshow',
      'SAN-SW-A-cfgactvshow.txt',
      '[SYNTHETIC SAMPLE] Z_SRV01_HBA1_ARRAY_CTA -> CtA Target WWPN',
      ['Target WWPN'],
      3,
      'Sheet 3: HBA & SAN Connectivity'
    ),
  },
  {
    id: 'wl-sanb-arr',
    fromId: 'ext-san-sw-b',
    toId: 'ext-storage-array',
    fromSide: 'bottom',
    toSide: 'top',
    label: 'Zone -> Array CtB',
    protocolMode: 'fc',
    flowCategory: 'storage',
    bidirectional: true,
    curveOffset: 42,
    inspection: makeLinkInspection(
      'wl-sanb-arr',
      'SAN-SW-B -> Storage Array CtB',
      'storage',
      'Hardware-zoned optical trunk delivering Fabric B SCSI frames into Array Controller B.',
      'cfgactvshow',
      'SAN-SW-B-cfgactvshow.txt',
      '[SYNTHETIC SAMPLE] Z_SRV01_HBA2_ARRAY_CTB -> CtB Target WWPN',
      ['Target WWPN'],
      3,
      'Sheet 3: HBA & SAN Connectivity'
    ),
  },
  {
    id: 'wl-arr-raid',
    fromId: 'ext-storage-array',
    toId: 'ext-raid-ssds',
    fromSide: 'bottom',
    toSide: 'top',
    label: 'LUN 104 Masking -> RAID',
    protocolMode: 'always',
    flowCategory: 'storage',
    bidirectional: true,
    inspection: makeLinkInspection(
      'wl-arr-raid',
      'LUN 104 Masking -> NVMe RAID-6 SSD Pool',
      'storage',
      'Maps Logical Volume LUN 104 down to striped NVMe SSD blocks.',
      'GET /api/volumes/LUN_104',
      'ARRAY-01-connections.json',
      '[SYNTHETIC SAMPLE] LUN 104 (2000 GiB) -> NVME_POOL_01',
      ['LUN 104', 'NAA_ID'],
      4,
      'Sheet 4: Storage & Disks'
    ),
  },

  // iSCSI Alternative Storage Cables
  {
    id: 'wl-nic-tor-iscsi',
    fromId: 'win-nic',
    toId: 'ext-tor-sw',
    fromSide: 'right',
    toSide: 'left',
    label: 'NIC-1 iSCSI TCP/3260 (VLAN 20)',
    protocolMode: 'iscsi',
    flowCategory: 'backup', // Cyan Ethernet iSCSI visual contrast!
    bidirectional: true,
    curveOffset: -18,
    inspection: makeLinkInspection(
      'wl-nic-tor-iscsi',
      'NIC-1 -> TOR-SW-01 (iSCSI VLAN 20 TCP/3260)',
      'network',
      'Carries SCSI-over-IP packets encapsulated in TCP/3260 out of Ethernet NIC-1 (IQN) onto isolated Storage VLAN 20.',
      'Get-IscsiSession ; Get-NetAdapter',
      'SRV-PROD-01-iSCSI.txt',
      '[SYNTHETIC SAMPLE] iqn.1991-05.com.microsoft:srv-prod-01 -> 10.24.20.10:3260',
      ['Initiator IQN', 'VLAN 20'],
      3,
      'Sheet 3: HBA & SAN Connectivity'
    ),
  },
  {
    id: 'wl-tor-arr-iscsi',
    fromId: 'ext-tor-sw',
    toId: 'ext-storage-array',
    fromSide: 'bottom',
    toSide: 'right',
    label: 'VLAN 20 iSCSI -> Array Target',
    protocolMode: 'iscsi',
    flowCategory: 'backup',
    bidirectional: true,
    curveOffset: 195,
    inspection: makeLinkInspection(
      'wl-tor-arr-iscsi',
      'TOR-SW-01 VLAN 20 -> Storage Array iSCSI Target Portal',
      'storage',
      'Routes jumbo-frame (MTU 9000) TCP/3260 iSCSI storage blocks from TOR-SW-01 directly to Array Target Port 10.24.20.10:3260.',
      'show vlan id 20',
      'TOR-SW-01-vlan20.txt',
      '[SYNTHETIC SAMPLE] VLAN 20 Storage -> Array iSCSI Target 10.24.20.10:3260',
      ['Target Portal IP:3260', 'Target IQN'],
      3,
      'Sheet 3: HBA & SAN Connectivity'
    ),
  },

  // Network & App Dependency Flow
  {
    id: 'wl-apps-sock',
    fromId: 'win-apps',
    toId: 'win-sockets',
    fromSide: 'bottom',
    toSide: 'top',
    label: 'PID :1433 / :443',
    protocolMode: 'always',
    flowCategory: 'network',
    bidirectional: true,
    curveOffset: -20,
    inspection: makeLinkInspection(
      'wl-apps-sock',
      'Applications -> Active Sockets (netstat -anbo)',
      'network',
      'Maps listening/established TCP ports directly to owning process IDs (sqlservr.exe 2412, w3wp.exe 4108).',
      'netstat -anbo',
      'SRV-PROD-01-netstat_anbo.txt',
      '[SYNTHETIC SAMPLE] TCP :1433 LISTENING [sqlservr.exe] PID 2412',
      ['Owning PID', 'LocalAddress:Port'],
      5,
      'Sheet 5: Network & Dependencies'
    ),
  },
  {
    id: 'wl-sock-ndis',
    fromId: 'win-sockets',
    toId: 'win-ndis',
    fromSide: 'bottom',
    toSide: 'top',
    label: 'TCP/IP & Defender FW',
    protocolMode: 'always',
    flowCategory: 'network',
    bidirectional: true,
    inspection: makeLinkInspection(
      'wl-sock-ndis',
      'Active Sockets -> NDIS & Host Firewall',
      'network',
      'Kernel tcpip.sys enforces Windows Defender Firewall inbound/outbound rules before handing frames to NDIS.',
      'Get-NetFirewallRule',
      'SRV-PROD-01-NETSTAT_RN.txt',
      '[SYNTHETIC SAMPLE] Inbound Rule Allow_SQL_1433 Action=Allow',
      ['LocalPort', 'RemoteAddress'],
      5,
      'Sheet 5: Network & Dependencies'
    ),
  },
  {
    id: 'wl-ndis-nic',
    fromId: 'win-ndis',
    toId: 'win-nic',
    fromSide: 'bottom',
    toSide: 'top',
    label: '10GbE Ethernet Frames',
    protocolMode: 'always',
    flowCategory: 'network',
    bidirectional: true,
    inspection: makeLinkInspection(
      'wl-ndis-nic',
      'NDIS -> Physical Ethernet NICs',
      'network',
      'Translates kernel packet buffers into 802.3 Ethernet frames on NIC-0 / NIC-1.',
      'Get-NetAdapter',
      'SRV-PROD-01-NetAdapter.txt',
      '[SYNTHETIC SAMPLE] NIC-0 00:50:56:AA:10:A1 Up 10 Gbps',
      ['MACAddress'],
      5,
      'Sheet 5: Network & Dependencies'
    ),
  },
  {
    id: 'wl-nic-tor',
    fromId: 'win-nic',
    toId: 'ext-tor-sw',
    fromSide: 'right',
    toSide: 'left',
    label: 'NIC-0 -> TOR-SW-01 (VLAN 10)',
    protocolMode: 'always',
    flowCategory: 'network',
    bidirectional: true,
    curveOffset: 16,
    inspection: makeLinkInspection(
      'wl-nic-tor',
      'NIC-0 -> TOR-SW-01 (Production VLAN 10)',
      'network',
      '10GbE production network uplink terminating on TOR-SW-01 port Te1/0/1.',
      'ipconfig /all ; show mac address-table',
      'TOR-SW-01-mac.txt',
      '[SYNTHETIC SAMPLE] 00:50:56:AA:10:A1 -> TOR-SW-01 Te1/0/1 (VLAN 10)',
      ['MACAddress', 'VLAN 10'],
      5,
      'Sheet 5: Network & Dependencies'
    ),
  },
  {
    id: 'wl-tor-fw',
    fromId: 'ext-tor-sw',
    toId: 'ext-firewall',
    fromSide: 'bottom',
    toSide: 'top',
    label: 'ACL Gate (:443 Allow / :1433 Deny)',
    protocolMode: 'always',
    flowCategory: 'network',
    bidirectional: true,
    inspection: makeLinkInspection(
      'wl-tor-fw',
      'TOR-SW-01 -> Corporate Firewall ACL',
      'network',
      'Shows perimeter firewall allowing :443 HTTPS to IIS while blocking direct external :1433 SQL access.',
      'GET /api/policies',
      'FW-CORP-01-acl.json',
      '[SYNTHETIC SAMPLE] ALLOW :443 | DENY :1433 External',
      ['IP:Port'],
      5,
      'Sheet 5: Network & Dependencies'
    ),
  },

  // Identity, NTP & Collection Pipeline
  {
    id: 'wl-lsass-ad',
    fromId: 'win-lsass',
    toId: 'ext-ad-dc',
    fromSide: 'right',
    toSide: 'left',
    label: 'Kerberos Auth (TCP/88)',
    protocolMode: 'always',
    flowCategory: 'identity',
    bidirectional: true,
    curveOffset: -20,
    inspection: makeLinkInspection(
      'wl-lsass-ad',
      'lsass.exe -> AD-DC-01 (Kerberos TCP/88)',
      'identity',
      'Authenticates domain users, service accounts, and WinRM sessions using Kerberos tickets.',
      'nltest /dsgetdc:corp.local',
      'SRV-PROD-01-Net_User.txt',
      '[SYNTHETIC SAMPLE] CORP\\SQL_Admins authenticated via AD-DC-01',
      ['Domain', 'User_ID'],
      7,
      'Sheet 7: Users & Groups'
    ),
  },
  {
    id: 'wl-ntp-ad',
    fromId: 'win-os-ntp',
    toId: 'ext-ad-dc',
    fromSide: 'right',
    toSide: 'left',
    label: 'w32tm NTP (UDP/123 <5m)',
    protocolMode: 'always',
    flowCategory: 'identity',
    bidirectional: true,
    curveOffset: 16,
    inspection: makeLinkInspection(
      'wl-ntp-ad',
      'w32tm -> AD-DC-01 (NTP UDP/123)',
      'identity',
      'Synchronizes server system clock within <5 minutes of AD-DC-01 so Kerberos authentication succeeds.',
      'w32tm /query /status',
      'SRV-PROD-01-System_info.txt',
      '[SYNTHETIC SAMPLE] Source: AD-DC-01.corp.local | Offset: +0.0041200s',
      ['FQDN', 'TimeOffset'],
      1,
      'Sheet 1: Server General Info'
    ),
  },
  {
    id: 'wl-col-winrm',
    fromId: 'ext-collector',
    toId: 'win-winrm',
    fromSide: 'left',
    toSide: 'right',
    label: 'WinRM :5985/5986 -> Raw .txt/.htm',
    protocolMode: 'always',
    flowCategory: 'identity',
    bidirectional: true,
    inspection: makeLinkInspection(
      'wl-col-winrm',
      'Data Collector -> WinRM Instrumentation (:5985/5986)',
      'identity',
      'Agentless collection transport pulling all 14 raw .txt/.htm inventory logs into the Parser -> DB -> 8-Sheet Report pipeline.',
      'Invoke-Command -ComputerName SRV-PROD-01',
      'collector_manifest.txt',
      '[SYNTHETIC SAMPLE] 14/14 Raw Files Collected -> Parser -> DB -> 8-Sheet Report',
      ['FQDN / ServerName'],
      1,
      'Sheet 1: Server General Info'
    ),
  },
];

// 5 PLAYABLE STEP-BY-STEP ANIMATED FLOW TOURS
export const WIN_FLOW_TOURS: WinFlowTour[] = [
  {
    id: 'tour-storage-io',
    number: 1,
    shortTitle: '1. Storage Block I/O',
    title: 'Tour 1 — Storage Block I/O (SQL -> E: -> MPIO -> HBA -> SAN -> Array)',
    domain: 'storage',
    defaultProtocol: 'fc',
    steps: [
      {
        id: 't1-s1',
        title: '1. SQL Server Writes Database Block to E:\\SQLData\\',
        narration: 'sqlservr.exe in Ring 3 writes database pages to NTFS mount point E:\\SQLData\\ (1,500 GiB) mapped to Logical Volumes in Layer 3.',
        badgeText: 'Ring 3 -> Layer 3 · NTFS Mount Point',
        activeNodeIds: ['win-apps', 'win-volumes'],
        activeLinkIds: ['wl-apps-vol'],
        keyCommandOrFormula: 'Get-CimInstance Win32_Volume  (Captures drive-less E:\\SQLData\\)',
      },
      {
        id: 't1-s2',
        title: '2. Partition -> Physical Disk -> MPIO Multipath Merge',
        narration: 'Logical volume sectors resolve to \\\\.\\PHYSICALDRIVE2 (2,000 GiB GPT). MPIO Engine merges dual redundant HBA paths (2/2 Active Round Robin) so Windows sees 1 disk instead of 2.',
        badgeText: 'Layer 3 -> Layer 2 · MPIO 2/2 Active',
        activeNodeIds: ['win-volumes', 'win-pdisks', 'win-mpio'],
        activeLinkIds: ['wl-vol-pdisk', 'wl-pdisk-mpio'],
        keyCommandOrFormula: 'mpclaim -s -d  |  Get-Disk | Select Number, UniqueId, Size',
      },
      {
        id: 't1-s3',
        title: '3. Dual-Port FC HBA & Optical SAN Fabric Zoning',
        narration: 'MPIO dispatches SCSI frames out of HBA-P1 (21:00:00:24:FF:31:D0:E6) and HBA-P2 (...D0:E7) over 16G optical fibre to air-gapped SAN-SW-A and SAN-SW-B.',
        badgeText: 'Layer 1 -> SAN Fabric · 16G FC Zoning',
        activeNodeIds: ['win-mpio', 'win-hba', 'ext-san-sw-a', 'ext-san-sw-b'],
        activeLinkIds: ['wl-mpio-hba', 'wl-hba-sana', 'wl-hba-sanb'],
        keyCommandOrFormula: 'Get-InitiatorPort  +  switchshow / nsshow / cfgactvshow',
      },
      {
        id: 't1-s4',
        title: '4. Array LUN 104 Masking -> NVMe RAID-6 SSDs',
        narration: 'SAN switches deliver zoned frames to Storage Array Controllers CtA/CtB, which match LUN 104 masking and stripe blocks across NVMe RAID-6 SSDs.',
        badgeText: 'Storage Array · LUN 104 -> RAID SSDs',
        activeNodeIds: ['ext-san-sw-a', 'ext-san-sw-b', 'ext-storage-array', 'ext-raid-ssds'],
        activeLinkIds: ['wl-sana-arr', 'wl-sanb-arr', 'wl-arr-raid'],
        keyCommandOrFormula: 'Join Key: Array NAA_ID == Windows Get-Disk.UniqueId',
      },
    ],
  },
  {
    id: 'tour-fc-iscsi',
    number: 2,
    shortTitle: '2. FC vs. iSCSI Compare',
    title: 'Tour 2 — Storage Protocol Comparison (FC vs. iSCSI)',
    domain: 'storage',
    defaultProtocol: 'fc',
    steps: [
      {
        id: 't2-s1',
        title: '1. Fibre Channel [FC]: Dedicated HBA WWPN + Optical SAN Switch',
        narration: 'In FC mode, storage uses dedicated PCIe HBA ports addressed by 16-hex WWPNs over isolated optical SAN switches (SAN-SW-A/B).',
        badgeText: 'FC Mode · HBA WWPN + SAN Switch',
        activeNodeIds: ['win-mpio', 'win-hba', 'ext-san-sw-a', 'ext-san-sw-b', 'ext-storage-array'],
        activeLinkIds: ['wl-mpio-hba', 'wl-hba-sana', 'wl-hba-sanb', 'wl-sana-arr', 'wl-sanb-arr'],
        protocolOverride: 'fc',
        keyCommandOrFormula: 'Get-InitiatorPort (ConnectionType = Fibre Channel)',
      },
      {
        id: 't2-s2',
        title: '2. iSCSI over Ethernet: NIC IQN + VLAN 20 + TCP Port 3260',
        narration: 'Switching to iSCSI bypasses FC HBAs & SAN switches—MPIO encapsulates SCSI inside TCP/3260 out of Ethernet NIC-1 (IQN) through TOR-SW-01 VLAN 20 to the Array!',
        badgeText: 'iSCSI Mode · NIC IQN + VLAN 20 + TCP :3260',
        activeNodeIds: ['win-mpio', 'win-ndis', 'win-nic', 'ext-tor-sw', 'ext-storage-array'],
        activeLinkIds: ['wl-mpio-ndis-iscsi', 'wl-ndis-nic', 'wl-nic-tor-iscsi', 'wl-tor-arr-iscsi'],
        protocolOverride: 'iscsi',
        keyCommandOrFormula: 'Get-IscsiSession  (Initiator IQN -> Target Portal :3260)',
      },
    ],
  },
  {
    id: 'tour-network-dep',
    number: 3,
    shortTitle: '3. Network & App Dependency',
    title: 'Tour 3 — Network & App Dependency (w3wp.exe -> Socket -> NIC -> TOR -> FW)',
    domain: 'network',
    steps: [
      {
        id: 't3-s1',
        title: '1. Process PID Binds Listening / Established Socket',
        narration: 'IIS worker w3wp.exe (PID 4108) and SQL sqlservr.exe (PID 2412) register TCP sockets visible in netstat -anbo.',
        badgeText: 'Layer 4 -> Layer 3 · PID Socket Bind',
        activeNodeIds: ['win-apps', 'win-sockets'],
        activeLinkIds: ['wl-apps-sock'],
        keyCommandOrFormula: 'netstat -anbo  (Maps :443 / :1433 back to Process PID)',
      },
      {
        id: 't3-s2',
        title: '2. Host Firewall, NDIS & 10GbE NIC MAC Uplink',
        narration: 'tcpip.sys validates Host Defender Firewall rules, then dispatches Ethernet frames via NIC-0 (MAC 00:50:56:AA:10:A1) to TOR-SW-01 VLAN 10.',
        badgeText: 'Layer 2 -> TOR Switch · VLAN 10',
        activeNodeIds: ['win-sockets', 'win-ndis', 'win-nic', 'ext-tor-sw'],
        activeLinkIds: ['wl-sock-ndis', 'wl-ndis-nic', 'wl-nic-tor'],
        keyCommandOrFormula: 'ipconfig /all  +  TOR-SW-01 show mac address-table',
      },
      {
        id: 't3-s3',
        title: '3. Perimeter Firewall ACL Boundary (:443 Allowed, :1433 Denied)',
        narration: 'Corporate Firewall permits external HTTPS (:443) to IIS while blocking direct external SQL (:1433)—proving OS LISTENING != external exposure!',
        badgeText: 'Firewall ACL · :443 Open / :1433 Blocked',
        activeNodeIds: ['ext-tor-sw', 'ext-firewall'],
        activeLinkIds: ['wl-tor-fw'],
        keyCommandOrFormula: 'Check Host FW + Corporate ACL before declaring port exposure',
      },
    ],
  },
  {
    id: 'tour-identity-auth',
    number: 4,
    shortTitle: '4. Identity & Kerberos Auth',
    title: 'Tour 4 — Identity & Kerberos Auth (lsass.exe -> w32tm NTP -> AD DC)',
    domain: 'identity',
    steps: [
      {
        id: 't4-s1',
        title: '1. Local SAM vs. AD Domain Auth & 5-Min NTP Sync Rule',
        narration: 'lsass.exe checks Local SAM for local accounts or requests Kerberos TGT tickets (TCP 88) from AD-DC-01—requiring w32tm NTP clock drift under 5 minutes.',
        badgeText: 'Kerberos TCP/88 · NTP UDP/123 (<5m)',
        activeNodeIds: ['win-lsass', 'win-os-ntp', 'ext-ad-dc'],
        activeLinkIds: ['wl-lsass-ad', 'wl-ntp-ad'],
        keyCommandOrFormula: 'Get-LocalUser (Member) vs Get-ADUser (DC Only) + w32tm /query',
      },
    ],
  },
  {
    id: 'tour-collection',
    number: 5,
    shortTitle: '5. Collection Pipeline',
    title: 'Tour 5 — End-to-End Data Collection Pipeline (RFP -> WinRM -> Raw -> 8-Sheet Report)',
    domain: 'identity',
    steps: [
      {
        id: 't5-s1',
        title: '1. Collector Authenticates & Queries WinRM (:5985/5986)',
        narration: 'After RFP scoping and Kerberos auth, the Data Collector connects over WinRM :5985 to Layer 4 Instrumentation without deploying persistent agents.',
        badgeText: 'Steps 1–5 · RFP -> Auth -> WinRM Script',
        activeNodeIds: ['ext-collector', 'win-winrm', 'win-lsass'],
        activeLinkIds: ['wl-col-winrm', 'wl-lsass-ad'],
        keyCommandOrFormula: 'Invoke-Command -ComputerName SRV-PROD-01 (Read-Only PowerShell)',
      },
      {
        id: 't5-s2',
        title: '2. Raw .txt/.htm Generation -> Count Check -> Parser -> 8-Sheet Report',
        narration: 'All 4 Windows layers output 14 raw .txt/.htm files -> verified for count/completeness -> Python/regex parsers normalize GiB, colon WWPNs, and Online/Linkdown states -> SQL DB -> 8 Clickable Report Sheets!',
        badgeText: 'Steps 6–11 · Raw -> Parser -> DB -> 8-Sheet Report',
        activeNodeIds: ['ext-collector', 'win-winrm', 'win-hw-identity', 'win-cpu-ram', 'win-hba', 'win-pdisks', 'win-volumes', 'win-sockets', 'win-sw-svc'],
        activeLinkIds: ['wl-col-winrm'],
        keyCommandOrFormula: 'Reverse Validation Flow: Report -> DB -> Parser -> Raw -> Command',
      },
    ],
  },
];
