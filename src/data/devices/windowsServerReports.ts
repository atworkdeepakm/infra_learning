import { ReportSheetSpec } from '../../types/infra';

export const WINDOWS_REPORT_SHEETS: ReportSheetSpec[] = [
  // =========================================================================
  // SHEET 1: SERVER GENERAL INFO
  // =========================================================================
  {
    sheetNumber: 1,
    id: 'sheet-general',
    name: 'Sheet 1: Server General Info',
    shortName: '1. General Info',
    description:
      'Master host inventory summary for SRV-PROD-01.corp.local. Blue underlined summary cells drill down directly into Sheets 2–8 filtered by ServerName.',
    commands: [
      'Get-ComputerInfo',
      'Get-CimInstance Win32_ComputerSystem',
      'Get-CimInstance Win32_BIOS',
      'Get-CimInstance Win32_OperatingSystem',
      'Get-CimInstance Win32_ComputerSystemProduct',
      'wmic bios get serialnumber',
      'systeminfo',
      'w32tm /query /status',
    ],
    rawFiles: [
      '*-SERVER_BRIEF.txt',
      '*-winmsd.txt',
      '*-Serial_No.txt',
      '*-System_info.txt',
      '*-SRVINFO_HOTFIXES.txt',
    ],
    sampleColumns: [
      { key: 'hostname', label: 'Hostname / FQDN' },
      { key: 'hardware', label: 'Manufacturer / Model / Serial' },
      { key: 'osBuild', label: 'OS & Uptime (Days)' },
      { key: 'computeLink', label: 'CPU / RAM', linkToSheet: 2, filterKey: 'ServerName=SRV-PROD-01' },
      { key: 'hbaLink', label: 'Online / Linkdown HBA', linkToSheet: 3, filterKey: 'ServerName=SRV-PROD-01' },
      { key: 'diskLink', label: 'Total Disks / Boot Disk', linkToSheet: 4, filterKey: 'ServerName=SRV-PROD-01' },
      { key: 'netLink', label: 'IP Address / Active Ports', linkToSheet: 5, filterKey: 'ServerName=SRV-PROD-01' },
      { key: 'swLink', label: 'Installed Packages / Missing KBs', linkToSheet: 6, filterKey: 'ServerName=SRV-PROD-01' },
      { key: 'userLink', label: 'Local Admins / Users', linkToSheet: 7, filterKey: 'ServerName=SRV-PROD-01' },
      { key: 'licLink', label: 'OS Activation Status', linkToSheet: 8, filterKey: 'ServerName=SRV-PROD-01' },
    ],
    sampleRows: [
      {
        hostname: 'SRV-PROD-01.corp.local (CORP Domain)',
        hardware: 'Dell Inc. PowerEdge R740 · SN: 7X9K2M3 (Physical)',
        osBuild: 'Win Server 2022 Datacenter (20348) · 48.2d',
        computeLink: '2S / 16C / 32T · 128 GiB DDR4 (2667 MHz)',
        hbaLink: '2 Online / 0 Linkdown (MPIO 2/2)',
        diskLink: '2 Disks (2100 GiB) · Boot: PHYSICALDRIVE0',
        netLink: '10.24.16.42 · 2 Listening (:1433, :443)',
        swLink: '46 Packages · 3 Recent KBs · 142 Services',
        userLink: '3 Local Admins · 6 Local Users',
        licLink: 'Licensed (KMS · Key: V3W4X)',
      },
    ],
    headers: [
      {
        id: 's1-host',
        reportName: 'Server General Info',
        mainCategory: 'Identity',
        reportColumnName: 'Hostname / FQDN / Domain',
        rawLogField: 'CsName / DNSHostName + Domain',
        command: 'Get-CimInstance Win32_ComputerSystem | Select DNSHostName, Domain, PartOfDomain',
        rawFileName: 'SRV-PROD-01-SERVER_BRIEF.txt',
        transformationLogic: 'CONCAT(UPPER(DNSHostName), ".", LOWER(Domain)); Composite PK = FQDN + Serial + UUID',
        drillDownTarget: 'Primary Filter Key across Sheets 2–8',
        clientInsight: 'InfraOps: Prevents collision when dev/prod environments share short NetBIOS names.',
        sampleValue: 'SRV-PROD-01.corp.local (corp.local)',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-SERVER_BRIEF.txt]
DNSHostName         : SRV-PROD-01
Domain              : corp.local
PartOfDomain        : True
Manufacturer        : Dell Inc.
Model               : PowerEdge R740
HypervisorPresent   : False`,
      },
      {
        id: 's1-hw',
        reportName: 'Server General Info',
        mainCategory: 'Chassis & Serial',
        reportColumnName: 'Manufacturer / Model / Serial / UUID',
        rawLogField: 'Manufacturer, Model, SerialNumber, UUID',
        command: 'Get-CimInstance Win32_BIOS ; Win32_ComputerSystemProduct ; wmic bios get serialnumber',
        rawFileName: 'SRV-PROD-01-Serial_No.txt',
        transformationLogic: 'Strip spaces/prefixes ("System Serial Number"); cross-check HypervisorPresent + vmms service for Phys vs VM',
        drillDownTarget: 'Hardware Refresh / Asset Reconciliation',
        clientInsight: 'FinOps: Matches OS records against Dell warranty/hardware CMDB without duplicate billing.',
        sampleValue: 'Dell Inc. / PowerEdge R740 / 7X9K2M3 / 4C4C4544-0058-3910-804B-B7C04F324D33',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-Serial_No.txt]
SerialNumber : 7X9K2M3
SMBIOSBIOSVersion : 2.18.1
ReleaseDate : 2023-08-14
UUID : 4C4C4544-0058-3910-804B-B7C04F324D33`,
      },
      {
        id: 's1-os',
        reportName: 'Server General Info',
        mainCategory: 'OS & Time',
        reportColumnName: 'OS Edition / Build / Uptime (Days) / NTP Source',
        rawLogField: 'Caption, BuildNumber, InstallDate, LastBootUpTime, Source',
        command: 'Get-CimInstance Win32_OperatingSystem ; systeminfo ; w32tm /query /status',
        rawFileName: 'SRV-PROD-01-System_info.txt',
        transformationLogic: 'Uptime_Days = ROUND((Collection_TS - LastBootUpTime) / 86400, 1); Flag NTP if > 300s drift',
        drillDownTarget: 'OS Activation & Patch Cadence (Sheets 6 & 8)',
        drillDownSheet: 8,
        clientInsight: 'SecOps: Long uptimes indicate pending kernel patch reboots; >5m NTP drift breaks Kerberos auth.',
        sampleValue: 'Windows Server 2022 Datacenter (20348) · 48.2 Days · Source: AD-DC-01.corp.local',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-System_info.txt]
Caption        : Microsoft Windows Server 2022 Datacenter
Version        : 10.0.20348
InstallDate    : 2023-03-10 09:14:22
LastBootUpTime : 2026-10-09 04:12:00
[w32tm /query /status]
Stratum: 2 (secondary reference) | Source: AD-DC-01.corp.local | Phase Offset: +0.0041200s`,
      },
      {
        id: 's1-compute-link',
        reportName: 'Server General Info',
        mainCategory: 'Summary Drill-Down',
        reportColumnName: 'CPU / RAM Summary',
        rawLogField: 'NumberOfCores, NumberOfLogicalProcessors, TotalPhysicalMemory',
        command: 'Aggregated from Sheet 2 (Win32_Processor + Win32_PhysicalMemory)',
        rawFileName: '*-Processor.txt & *-Memory.txt',
        transformationLogic: 'SUM(NumberOfCores) + "C / " + ROUND(TotalPhysicalMemory / 1024^3, 0) + " GiB"',
        drillDownTarget: 'Sheet 2: Compute (CPU & RAM)',
        drillDownSheet: 2,
        clientInsight: 'FinOps: Right-sizing and per-core SQL Server / Windows Datacenter licensing audit.',
        sampleValue: '2S / 16C / 32T · 128 GiB DDR4 (2667 MHz)',
        syntheticSnippet: `[SYNTHETIC SUMMARY JOIN]
ServerName = SRV-PROD-01 -> Joins to Sheet 2 Compute rows (2 CPU sockets, 4 RAM DIMMs).`,
      },
      {
        id: 's1-hba-link',
        reportName: 'Server General Info',
        mainCategory: 'Summary Drill-Down',
        reportColumnName: 'Online / Linkdown HBA',
        rawLogField: 'OperationalStatus (Normalized)',
        command: 'Aggregated from Sheet 3 (Get-InitiatorPort + MSFC_FCAdapterHBAAttributes)',
        rawFileName: '*-HBA_INFO.txt',
        transformationLogic: 'COUNT(State="Online") + " Online / " + COUNT(State="Linkdown") + " Linkdown"',
        drillDownTarget: 'Sheet 3: HBA & SAN Connectivity',
        drillDownSheet: 3,
        clientInsight: 'InfraOps: Any non-zero Linkdown count exposes a Single Point of Failure (SPOF) on SAN.',
        sampleValue: '2 Online / 0 Linkdown (MPIO 2/2)',
        syntheticSnippet: `[SYNTHETIC SUMMARY JOIN]
ServerName = SRV-PROD-01 -> Joins to Sheet 3 HBA rows (HBA-P1 Operational, HBA-P2 Operational).`,
      },
      {
        id: 's1-disk-link',
        reportName: 'Server General Info',
        mainCategory: 'Summary Drill-Down',
        reportColumnName: 'Total Disks / Boot Disk',
        rawLogField: 'COUNT(DISTINCT DeviceID) + BootDevice',
        command: 'Aggregated from Sheet 4 (Get-Disk + Win32_DiskDrive)',
        rawFileName: '*-PHYSICAL_DISKS.HTM & *-DSKPART_LIST.txt',
        transformationLogic: 'Total_Disk_Count = COUNT(DISTINCT DeviceID); NEVER add Logical Volume counts!',
        drillDownTarget: 'Sheet 4: Storage & Disks',
        drillDownSheet: 4,
        clientInsight: 'FinOps: Prevents 2x storage over-reporting caused by counting raw disks + volumes together.',
        sampleValue: '2 Disks (2100 GiB) · Boot: PHYSICALDRIVE0',
        syntheticSnippet: `[SYNTHETIC SUMMARY JOIN]
ServerName = SRV-PROD-01 -> Joins to Sheet 4 Storage (PHYSICALDRIVE0 100 GiB + PHYSICALDRIVE2 2000 GiB).`,
      },
    ],
  },

  // =========================================================================
  // SHEET 2: COMPUTE (CPU & RAM)
  // =========================================================================
  {
    sheetNumber: 2,
    id: 'sheet-compute',
    name: 'Sheet 2: Compute (CPU & RAM)',
    shortName: '2. Compute',
    description:
      'Physical sockets, cores (licensing anchor), logical threads, DIMM-level SMBIOS speed/down-clocking, slot estimates, and pagefile usage.',
    commands: [
      'Get-CimInstance Win32_Processor',
      'Get-CimInstance Win32_PhysicalMemory',
      'Get-CimInstance Win32_PhysicalMemoryArray',
      'Get-CimInstance Win32_PageFileUsage',
    ],
    rawFiles: ['*-Processor.txt', '*-Memory.txt', '*-PageFile.txt'],
    sampleColumns: [
      { key: 'socket', label: 'Socket / CPU Model' },
      { key: 'coresThreads', label: 'Cores / Threads' },
      { key: 'dimmBank', label: 'DIMM Bank / Slot' },
      { key: 'memType', label: 'SMBIOS Type & Capacity' },
      { key: 'clocks', label: 'Rated vs Configured Clock' },
      { key: 'slotsEst', label: 'Est. Free Slots' },
      { key: 'pagefile', label: 'Pagefile (Alloc / Peak)' },
    ],
    sampleRows: [
      {
        socket: 'CPU1 · Intel Xeon Gold 6226R',
        coresThreads: '8 Cores / 16 Threads (2.9 GHz)',
        dimmBank: 'A1 / DIMM_A1 (Micron 36ASF4G72PZ)',
        memType: 'DDR4 (Code 26) · DIMM (FF=8) · 32 GiB',
        clocks: 'Rated: 3200 MHz -> Config: 2667 MHz',
        slotsEst: '4 / 8 Free (MemoryDevices=8)',
        pagefile: 'C:\\pagefile.sys · 16384 / 4120 MB',
      },
      {
        socket: 'CPU2 · Intel Xeon Gold 6226R',
        coresThreads: '8 Cores / 16 Threads (2.9 GHz)',
        dimmBank: 'B1 / DIMM_B1 (Micron 36ASF4G72PZ)',
        memType: 'DDR4 (Code 26) · DIMM (FF=8) · 32 GiB',
        clocks: 'Rated: 3200 MHz -> Config: 2667 MHz',
        slotsEst: '4 / 8 Free (MemoryDevices=8)',
        pagefile: 'C:\\pagefile.sys · 16384 / 4120 MB',
      },
    ],
    headers: [
      {
        id: 's2-cpu',
        reportName: 'Compute (CPU & RAM)',
        mainCategory: 'Processor Topology',
        reportColumnName: 'CPU Model / Sockets / Physical Cores / Threads',
        rawLogField: 'Name, SocketDesignation, NumberOfCores, NumberOfLogicalProcessors, MaxClockSpeed',
        command: 'Get-CimInstance Win32_Processor | Select DeviceID, Name, NumberOfCores, NumberOfLogicalProcessors, MaxClockSpeed',
        rawFileName: 'SRV-PROD-01-Processor.txt',
        transformationLogic: 'Sockets = COUNT(DeviceID); Total_Physical_Cores = SUM(NumberOfCores); Total_Threads = SUM(NumberOfLogicalProcessors)',
        drillDownTarget: 'Layer 1 CPU Hardware Card',
        clientInsight: 'FinOps: Microsoft Windows Server & SQL Server Standard/Enterprise are licensed per Physical Core (min 16 cores/server), NOT per thread.',
        sampleValue: '2 Sockets · 16 Physical Cores · 32 Threads @ 2900 MHz',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-Processor.txt]
DeviceID                  : CPU0
Name                      : Intel(R) Xeon(R) Gold 6226R CPU @ 2.90GHz
NumberOfCores             : 8
NumberOfLogicalProcessors : 16
MaxClockSpeed             : 2900
DeviceID                  : CPU1
Name                      : Intel(R) Xeon(R) Gold 6226R CPU @ 2.90GHz
NumberOfCores             : 8
NumberOfLogicalProcessors : 16`,
      },
      {
        id: 's2-dimm',
        reportName: 'Compute (CPU & RAM)',
        mainCategory: 'Physical Memory',
        reportColumnName: 'Total RAM (GiB) / BankLabel / PartNumber / Type / FormFactor',
        rawLogField: 'Capacity, BankLabel, PartNumber, SMBIOSMemoryType, FormFactor',
        command: 'Get-CimInstance Win32_PhysicalMemory | Select BankLabel, PartNumber, Capacity, SMBIOSMemoryType, FormFactor',
        rawFileName: 'SRV-PROD-01-Memory.txt',
        transformationLogic: 'DIMM_GiB = Capacity / 1073741824; Decode SMBIOSMemoryType (26=DDR4, 34=DDR5) & FormFactor (8=DIMM, 12=SODIMM)',
        drillDownTarget: 'Hardware Upgrade & DIMM Match Check',
        clientInsight: 'InfraOps: Mixing FormFactors or unbuffered/registered DIMMs causes POST memory errors.',
        sampleValue: '4 x 32 GiB (128 GiB) · DDR4 (26) · DIMM (8)',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-Memory.txt]
BankLabel            : A1
DeviceLocator        : DIMM_A1
PartNumber           : 36ASF4G72PZ-3G2E1
Capacity             : 34359738368
SMBIOSMemoryType     : 26
FormFactor           : 8
Speed                : 3200
ConfiguredClockSpeed : 2667`,
      },
      {
        id: 's2-clock',
        reportName: 'Compute (CPU & RAM)',
        mainCategory: 'Clock & Slots',
        reportColumnName: 'Rated Speed vs ConfiguredClockSpeed & Estimated Free Slots',
        rawLogField: 'Speed, ConfiguredClockSpeed, MemoryDevices',
        command: 'Get-CimInstance Win32_PhysicalMemory ; Get-CimInstance Win32_PhysicalMemoryArray | Select MemoryDevices, MaxCapacity',
        rawFileName: 'SRV-PROD-01-Memory.txt',
        transformationLogic: 'Downclock_Flag = (ConfiguredClockSpeed < Speed); Free_Slots_Est = MemoryDevices - COUNT(Win32_PhysicalMemory)',
        drillDownTarget: 'RAM Expansion Readiness',
        clientInsight: 'InfraOps: 3200 MHz DIMMs running at 2667 MHz signal mixed DIMM speeds or CPU IMC down-clocking; MemoryDevices is an SMBIOS estimate.',
        sampleValue: '3200 MHz Rated -> 2667 MHz Configured · 4 / 8 Est. Free Slots',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-Memory.txt (Array)]
MemoryDevices : 8
MaxCapacity   : 1572864000
# Notice: Installed 4 DIMMs -> Estimated Free Slots = 8 - 4 = 4 (Verify physical slots on chassis).`,
      },
      {
        id: 's2-pagefile',
        reportName: 'Compute (CPU & RAM)',
        mainCategory: 'Virtual Memory',
        reportColumnName: 'Pagefile Allocated / Current / Peak (MB)',
        rawLogField: 'Name, AllocatedBaseSize, CurrentUsage, PeakUsage',
        command: 'Get-CimInstance Win32_PageFileUsage | Select Name, AllocatedBaseSize, CurrentUsage, PeakUsage',
        rawFileName: 'SRV-PROD-01-PageFile.txt',
        transformationLogic: 'Keep in MB (or DIV 1024 for GiB); Do NOT report PeakUsage > 0 as "RAM 100% full"',
        drillDownTarget: 'Layer 3 Virtual Memory Manager',
        clientInsight: 'InfraOps: Windows proactively writes idle pages to pagefile.sys even with plenty of free physical RAM.',
        sampleValue: 'C:\\pagefile.sys · 16384 MB Alloc / 1240 MB Current / 4120 MB Peak',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-PageFile.txt]
Name              : C:\\pagefile.sys
AllocatedBaseSize : 16384
CurrentUsage      : 1240
PeakUsage         : 4120`,
      },
    ],
  },

  // =========================================================================
  // SHEET 3: HBA & SAN CONNECTIVITY
  // =========================================================================
  {
    sheetNumber: 3,
    id: 'sheet-hba',
    name: 'Sheet 3: HBA & SAN Connectivity',
    shortName: '3. HBA & SAN',
    description:
      'Dual-port Fibre Channel / iSCSI initiator WWNs, driver/firmware levels, normalized Online/Linkdown port states, and MPIO multipath load-balancing.',
    commands: [
      'Get-InitiatorPort',
      'Get-CimInstance -Namespace root\\wmi -ClassName MSFC_FCAdapterHBAAttributes',
      'mpclaim -s -d',
      'Get-CimInstance -Namespace root\\wmi -ClassName mpio_disk_info',
    ],
    rawFiles: ['*-HBA_INFO.txt', '*-QLOGIC_INFO.txt', '*-MPIO_DISK_INFO.txt', '*-INQ_MAPINFO.txt'],
    sampleColumns: [
      { key: 'portName', label: 'Port / Adapter Model' },
      { key: 'wwnn', label: 'Node WWN (WWNN)' },
      { key: 'wwpn', label: 'Port WWN (WWPN) / IQN' },
      { key: 'connType', label: 'Type & Speed' },
      { key: 'normState', label: 'Normalized State' },
      { key: 'mpio', label: 'MPIO Paths & LB Policy' },
    ],
    sampleRows: [
      {
        portName: 'HBA-P1 · QLogic QLE2742 (FW 9.10.02)',
        wwnn: '20:00:00:24:ff:31:d0:e6',
        wwpn: '21:00:00:24:ff:31:d0:e6',
        connType: 'Fibre Channel · 16 Gbps',
        normState: 'Online (Raw: Operational)',
        mpio: 'MPIO0 · 2/2 Paths · Round Robin (RR)',
      },
      {
        portName: 'HBA-P2 · QLogic QLE2742 (FW 9.10.02)',
        wwnn: '20:00:00:24:ff:31:d0:e6',
        wwpn: '21:00:00:24:ff:31:d0:e7',
        connType: 'Fibre Channel · 16 Gbps',
        normState: 'Online (Raw: Operational)',
        mpio: 'MPIO0 · 2/2 Paths · Round Robin (RR)',
      },
    ],
    headers: [
      {
        id: 's3-wwn',
        reportName: 'HBA & SAN Connectivity',
        mainCategory: 'HBA Identity',
        reportColumnName: 'Adapter Model / Driver / Firmware / WWNN / WWPN',
        rawLogField: 'Model, DriverVersion, FirmwareVersion, NodeAddress, PortAddress',
        command: 'Get-InitiatorPort ; Get-CimInstance -Namespace root\\wmi -ClassName MSFC_FCAdapterHBAAttributes',
        rawFileName: 'SRV-PROD-01-HBA_INFO.txt',
        transformationLogic: 'UPPER + insert colons every 2 hex chars -> 21:00:00:24:FF:31:D0:E6 for exact SAN Switch nsshow Join Key',
        drillDownTarget: 'SAN Switch Fabric A/B Active Zoning Join',
        clientInsight: 'InfraOps: Normalized colon WWPN enables automated cross-matching from Server -> Switch -> Storage Array.',
        sampleValue: 'QLE2742 · FW 9.10.02 · WWPN 21:00:00:24:FF:31:D0:E6',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-HBA_INFO.txt]
InstanceName   : PCI\\VEN_1077&DEV_2261\\0
Model          : QLE2742 Dual Port 32Gb/16Gb FC Adapter
DriverVersion  : 9.4.8.20
FirmwareVersion: 9.10.02
NodeAddress    : 20000024ff31d0e6
PortAddress    : 21000024ff31d0e6
ConnectionType : Fibre Channel
PortSpeed      : 16 Gbps
OperationalStatus : Operational`,
      },
      {
        id: 's3-state',
        reportName: 'HBA & SAN Connectivity',
        mainCategory: 'Port Health',
        reportColumnName: 'Port Speed (Gbps) & Normalized Port State',
        rawLogField: 'PortSpeed, OperationalStatus / LinkState',
        command: 'Get-InitiatorPort | Select PortAddress, ConnectionType, OperationalStatus',
        rawFileName: 'SRV-PROD-01-QLOGIC_INFO.txt',
        transformationLogic: 'Map ("Operational", "Link Up", "Active") -> "Online"; Map ("Link Down", "Offline", "Error") -> "Linkdown"',
        drillDownTarget: 'Sheet 1 Online / Linkdown HBA Summary',
        drillDownSheet: 1,
        clientInsight: 'InfraOps: Standardizing vendor strings ("Operational" vs "Link Up") prevents false red alerts in dashboards.',
        sampleValue: '16 Gbps · Online (Raw: Operational)',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-QLOGIC_INFO.txt]
Port 1 (21:00:00:24:FF:31:D0:E6): Link Up @ 16 Gbps SFP+ Optical
Port 2 (21:00:00:24:FF:31:D0:E7): Link Up @ 16 Gbps SFP+ Optical`,
      },
      {
        id: 's3-mpio',
        reportName: 'HBA & SAN Connectivity',
        mainCategory: 'Multipath',
        reportColumnName: 'MPIO Path Count & Load Balancing Policy',
        rawLogField: 'MPIO Disk, NumberOfPaths, LoadBalancePolicy',
        command: 'mpclaim -s -d ; Get-CimInstance -Namespace root\\wmi -ClassName mpio_disk_info',
        rawFileName: 'SRV-PROD-01-MPIO_DISK_INFO.txt',
        transformationLogic: 'Verify PathCount >= 2 for SAN LUNs; Flag PathCount == 1 as SPOF Warning; Extract LB policy (RR / FO)',
        drillDownTarget: 'Sheet 4 Physical Disks (PHYSICALDRIVE#)',
        drillDownSheet: 4,
        clientInsight: 'InfraOps: Missing MPIO causes 1 SAN LUN to show as 2 duplicate Windows disks—a catastrophic capacity & corruption risk.',
        sampleValue: 'MPIO Disk0 -> PHYSICALDRIVE2 · 2 Paths · RR (Round Robin)',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-MPIO_DISK_INFO.txt]
MPIO Disk    System Disk  LB Policy    DSM Name
-------------------------------------------------------------------
MPIO Disk0   Disk 2       RR           Microsoft DSM
  Path ID: 0000000077030000 | State: Active/Optimized (HBA-P1 -> SAN-SW-A)
  Path ID: 0000000077040000 | State: Active/Optimized (HBA-P2 -> SAN-SW-B)`,
      },
    ],
  },

  // =========================================================================
  // SHEET 4: STORAGE & DISKS (PHYSICAL + LOGICAL SEPARATED)
  // =========================================================================
  {
    sheetNumber: 4,
    id: 'sheet-storage',
    name: 'Sheet 4: Storage & Disks (Physical + Logical)',
    shortName: '4. Storage & Disks',
    description:
      'Strictly separates Physical Block Disks (PHYSICALDRIVE0..N) from Logical Volumes & NTFS Folder Mount Points so raw and filesystem storage are never double-counted.',
    commands: [
      'Get-Disk',
      'Get-CimInstance Win32_DiskDrive',
      'diskpart (list disk / list volume)',
      'Get-CimInstance Win32_LogicalDisk',
      'Get-CimInstance Win32_Volume',
      'Get-Volume',
    ],
    rawFiles: ['*-PHYSICAL_DISKS.HTM', '*-DSKPART_LIST.txt', '*-DSKPART_VOLS.txt', '*-Logical_Disks.txt'],
    sampleColumns: [
      { key: 'layer', label: 'Layer (Physical vs Logical)' },
      { key: 'idPath', label: 'DeviceID / Drive or Mount' },
      { key: 'busOrFs', label: 'Bus / LUN ID or Filesystem' },
      { key: 'styleOrLabel', label: 'Partition Style or Label' },
      { key: 'totalGib', label: 'Total (GiB)' },
      { key: 'usedFree', label: 'Used / Free / Util %' },
    ],
    sampleRows: [
      {
        layer: 'PHYSICAL BLOCK DISK',
        idPath: 'Disk 0 (\\\\.\\PHYSICALDRIVE0)',
        busOrFs: 'RAID / PERC H740P (SCSI 0:2:0)',
        styleOrLabel: 'GPT · SN: 6B0392A1',
        totalGib: '100.00 GiB',
        usedFree: 'Allocated to C:\\ (Boot)',
      },
      {
        layer: 'PHYSICAL BLOCK DISK',
        idPath: 'Disk 2 (\\\\.\\PHYSICALDRIVE2)',
        busOrFs: 'Fibre Channel · SAN LUN 104 (NAA 6006...0104)',
        styleOrLabel: 'GPT · MPIO Multi-Path',
        totalGib: '2000.00 GiB',
        usedFree: 'Allocated to E:\\ + Mount',
      },
      {
        layer: 'LOGICAL VOLUME',
        idPath: 'C:\\ (Drive Letter)',
        busOrFs: 'NTFS',
        styleOrLabel: 'OS_System',
        totalGib: '99.45 GiB',
        usedFree: '48.20 / 51.25 GiB (48.5%)',
      },
      {
        layer: 'LOGICAL VOLUME',
        idPath: 'E:\\ (Drive Letter)',
        busOrFs: 'NTFS',
        styleOrLabel: 'SQL_Binaries',
        totalGib: '500.00 GiB',
        usedFree: '185.00 / 315.00 GiB (37.0%)',
      },
      {
        layer: 'NTFS MOUNT POINT',
        idPath: 'E:\\SQLData\\ (No Drive Letter!)',
        busOrFs: 'NTFS (Win32_Volume Only)',
        styleOrLabel: 'SQL_UserDB_LUN104',
        totalGib: '1500.00 GiB',
        usedFree: '1125.00 / 375.00 GiB (75.0%)',
      },
    ],
    headers: [
      {
        id: 's4-phys',
        reportName: 'Storage & Disks',
        mainCategory: 'Physical Block Disks',
        reportColumnName: 'DiskNumber / DeviceID / BusType / SCSI LUN ID / GPT|MBR / GiB',
        rawLogField: 'Index, DeviceID, InterfaceType, SCSILogicalUnit, PartitionStyle, Size',
        command: 'Get-Disk | Select Number, FriendlyName, BusType, UniqueId, PartitionStyle, Size ; Win32_DiskDrive',
        rawFileName: 'SRV-PROD-01-PHYSICAL_DISKS.HTM & *-DSKPART_LIST.txt',
        transformationLogic: 'Raw_GiB = ROUND(Size / 1024^3, 2); Total_Disk_Count = COUNT(DISTINCT DeviceID)',
        drillDownTarget: 'Layer 2 Physical Disk -> Storage Array LUN NAA Match',
        clientInsight: 'FinOps: Joins directly to SAN Storage Array LUN Serial/NAA ID to trace chargeback per application.',
        sampleValue: '\\\\.\\PHYSICALDRIVE2 · FC SAN · LUN 104 · GPT · 2000.00 GiB',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-DSKPART_LIST.txt]
  Disk ###  Status         Size     Free     Dyn  Gpt
  --------  -------------  -------  -------  ---  ---
  Disk 0    Online          100 GB      0 B        *
  Disk 2    Online         2000 GB      0 B        *`,
      },
      {
        id: 's4-log',
        reportName: 'Storage & Disks',
        mainCategory: 'Logical Volumes & Mounts',
        reportColumnName: 'DriveLetter / Mount Point / Filesystem / Total / Used / Free / Util%',
        rawLogField: 'Name (MountPath), FileSystem, Capacity, FreeSpace',
        command: 'Get-CimInstance Win32_Volume | Select Name, Label, FileSystem, Capacity, FreeSpace ; diskpart list volume',
        rawFileName: 'SRV-PROD-01-DSKPART_VOLS.txt & *-Logical_Disks.txt',
        transformationLogic: 'Total_GiB = Capacity / 1024^3; Free_GiB = FreeSpace / 1024^3; Used_GiB = Total_GiB - Free_GiB; Util% = (Used / Total) * 100',
        drillDownTarget: 'Layer 3 Logical Volumes & SQL Capacity Forecast',
        clientInsight: 'InfraOps: Using Win32_Volume instead of Win32_LogicalDisk ensures E:\\SQLData\\ mount points (1500 GiB) are NOT missed!',
        sampleValue: 'E:\\SQLData\\ · NTFS · 1500.00 GiB Total · 1125.00 GiB Used (75.0%)',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-DSKPART_VOLS.txt]
  Volume ###  Ltr  Label            Fs     Type        Size     Status
  ----------  ---  ---------------  -----  ----------  -------  ---------
  Volume 1     C   OS_System        NTFS   Partition    99 GB   Healthy
  Volume 2     E   SQL_Binaries     NTFS   Partition   500 GB   Healthy
  Volume 3         SQL_UserDB_LUN   NTFS   Partition  1500 GB   Healthy
    Mount Path: E:\\SQLData\\`,
      },
    ],
  },

  // =========================================================================
  // SHEET 5: NETWORK & DEPENDENCIES
  // =========================================================================
  {
    sheetNumber: 5,
    id: 'sheet-network',
    name: 'Sheet 5: Network & Dependencies',
    shortName: '5. Network & Ports',
    description:
      'Physical NIC hardware, IPv4/Subnet/Gateway/DNS, routing table, and active TCP/UDP sockets mapped to owning Process PIDs for app dependency mapping.',
    commands: [
      'Get-NetAdapter',
      'Get-CimInstance Win32_NetworkAdapter',
      'ipconfig /all',
      'Get-NetIPConfiguration',
      'netstat -rn',
      'netstat -anbo',
      'Get-NetTCPConnection',
    ],
    rawFiles: ['*-ipconfig.txt', '*-NETSTAT_RN.txt', '*-netstat_anbo.txt'],
    sampleColumns: [
      { key: 'nic', label: 'NIC / MAC / Link Speed' },
      { key: 'ip', label: 'IPv4 / Subnet / Gateway / DNS' },
      { key: 'protoSocket', label: 'Proto · Local -> Remote' },
      { key: 'state', label: 'Socket State' },
      { key: 'process', label: 'Owning Process (PID)' },
    ],
    sampleRows: [
      {
        nic: 'NIC-0 · 00:50:56:AA:10:A1 (10GbE Up)',
        ip: '10.24.16.42/24 · GW 10.24.16.1 · DNS 10.24.16.10',
        protoSocket: 'TCP · 0.0.0.0:1433 -> 0.0.0.0:0',
        state: 'LISTENING',
        process: 'sqlservr.exe (PID 2412)',
      },
      {
        nic: 'NIC-0 · 00:50:56:AA:10:A1 (10GbE Up)',
        ip: '10.24.16.42/24 · Static IPv4',
        protoSocket: 'TCP · 10.24.16.42:443 -> 10.24.90.15:54112',
        state: 'ESTABLISHED',
        process: 'w3wp.exe (PID 4108)',
      },
    ],
    headers: [
      {
        id: 's5-nic',
        reportName: 'Network & Dependencies',
        mainCategory: 'NIC & IP Config',
        reportColumnName: 'NIC Name / MAC / Speed / IPv4 / Gateway / DNS / Routes',
        rawLogField: 'Description, Physical Address, LinkSpeed, IPv4 Address, Default Gateway, DNS Servers',
        command: 'ipconfig /all ; Get-NetAdapter ; netstat -rn',
        rawFileName: 'SRV-PROD-01-ipconfig.txt & *-NETSTAT_RN.txt',
        transformationLogic: 'Normalize MAC (upper colon XX:XX:XX:XX:XX:XX) to join against TOR Switch MAC Table; Extract DHCP Enabled flag',
        drillDownTarget: 'TOR L2 Switch VLAN & L3 Gateway',
        clientInsight: 'InfraOps: Confirms static vs DHCP assignment and ties server NICs physically to switch ports.',
        sampleValue: 'NIC-0 · 00:50:56:AA:10:A1 · 10 Gbps · 10.24.16.42/24',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-ipconfig.txt]
Ethernet adapter NIC-0:
   Description . . . . . . . . . . . : Broadcom NetXtreme E-Series 10GbE
   Physical Address. . . . . . . . . : 00-50-56-AA-10-A1
   DHCP Enabled. . . . . . . . . . . : No
   IPv4 Address. . . . . . . . . . . : 10.24.16.42(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.24.16.1
   DNS Servers . . . . . . . . . . . : 10.24.16.10`,
      },
      {
        id: 's5-sock',
        reportName: 'Network & Dependencies',
        mainCategory: 'Sockets & PIDs',
        reportColumnName: 'Proto / Local IP:Port / Remote IP:Port / State / Process (PID)',
        rawLogField: 'Proto, Local Address, Foreign Address, State, PID, [Executable]',
        command: 'netstat -anbo ; Get-NetTCPConnection | Select LocalAddress, LocalPort, RemoteAddress, State, OwningProcess',
        rawFileName: 'SRV-PROD-01-netstat_anbo.txt',
        transformationLogic: 'Parse multi-line netstat -anbo block tying [sqlservr.exe] onto owning PID row; filter ephemeral clients for dependency map',
        drillDownTarget: 'Migration Dependency Graph',
        clientInsight: 'SecOps & Migration: Reveals live upstream/downstream dependencies before moving workloads, plus open attack surface.',
        sampleValue: 'TCP 0.0.0.0:1433 LISTENING -> sqlservr.exe (PID 2412)',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-netstat_anbo.txt]
  Proto  Local Address          Foreign Address        State           PID
  TCP    0.0.0.0:1433           0.0.0.0:0              LISTENING       2412
  [sqlservr.exe]
  TCP    10.24.16.42:443        10.24.90.15:54112      ESTABLISHED     4108
  [w3wp.exe]`,
      },
    ],
  },

  // =========================================================================
  // SHEET 6: SOFTWARE, PATCHES & SERVICES
  // =========================================================================
  {
    sheetNumber: 6,
    id: 'sheet-software',
    name: 'Sheet 6: Software, Patches & Services',
    shortName: '6. Software & Services',
    description:
      'Safe Registry Uninstall software inventory (64-bit + WOW6432Node without Win32_Product), Windows KB Hotfixes, and Windows Services with logon accounts.',
    commands: [
      'Get-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
      'Get-ItemProperty HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
      'Get-CimInstance Win32_Service',
      'Get-HotFix',
    ],
    rawFiles: ['*-INSTALLED_SFTWR.txt', '*-Services.txt', '*-SRVINFO_HOTFIXES.txt'],
    sampleColumns: [
      { key: 'kind', label: 'Type' },
      { key: 'name', label: 'Software / KB / Service Name' },
      { key: 'version', label: 'Version / Publisher' },
      { key: 'archOrMode', label: 'Arch or StartMode' },
      { key: 'detail', label: 'InstallDate / State / Logon Account' },
    ],
    sampleRows: [
      {
        kind: 'SOFTWARE (64-BIT)',
        name: 'Microsoft SQL Server 2019 (64-bit)',
        version: '15.0.4375.4 · Microsoft Corp',
        archOrMode: 'x64 Registry Hive',
        detail: 'Installed: 2023-03-14',
      },
      {
        kind: 'HOTFIX / PATCH',
        name: 'KB5044281 (Security Update)',
        version: 'Windows Server 2022',
        archOrMode: 'OS Cumulative',
        detail: 'InstalledOn: 2026-10-12',
      },
      {
        kind: 'SERVICE',
        name: 'MSSQLSERVER (SQL Server)',
        version: 'Auto Start',
        archOrMode: 'Automatic',
        detail: 'Running · Account: CORP\\svc_sqlprod',
      },
    ],
    headers: [
      {
        id: 's6-sw',
        reportName: 'Software, Patches & Services',
        mainCategory: 'Installed Software',
        reportColumnName: 'DisplayName / Version / Publisher / InstallDate / Architecture',
        rawLogField: 'DisplayName, DisplayVersion, Publisher, InstallDate',
        command: 'Get-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\* + WOW6432Node',
        rawFileName: 'SRV-PROD-01-INSTALLED_SFTWR.txt',
        transformationLogic: 'Union 64-bit + WOW6432Node hives; deduplicate on DisplayName + DisplayVersion; flag Commercial Vendors (SQL/Oracle)',
        drillDownTarget: 'Software License Compliance & Modernization',
        clientInsight: 'FinOps: Discovers commercial software safely WITHOUT invoking Win32_Product (which triggers MSI repair storms).',
        sampleValue: 'Microsoft SQL Server 2019 · 15.0.4375.4 · x64',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-INSTALLED_SFTWR.txt]
DisplayName    : Microsoft SQL Server 2019 (64-bit)
DisplayVersion : 15.0.4375.4
Publisher      : Microsoft Corporation
InstallDate    : 20230314
RegistryHive   : HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall`,
      },
      {
        id: 's6-svc',
        reportName: 'Software, Patches & Services',
        mainCategory: 'Patches & Services',
        reportColumnName: 'KB Hotfix ID & Service Name / StartMode / State / Logon Account',
        rawLogField: 'HotFixID, InstalledOn, Name, StartMode, State, StartName',
        command: 'Get-HotFix ; Get-CimInstance Win32_Service | Select Name, DisplayName, StartMode, State, StartName',
        rawFileName: 'SRV-PROD-01-Services.txt & *-SRVINFO_HOTFIXES.txt',
        transformationLogic: 'Flag non-built-in StartName service accounts (e.g. CORP\\svc_sqlprod) & days since newest HotFix InstalledOn',
        drillDownTarget: 'SecOps Service Account & Patch Posture',
        clientInsight: 'SecOps: Domain service accounts on Automatic services break cleanly if passwords rotate unexpectedly.',
        sampleValue: 'KB5044281 (2026-10-12) · MSSQLSERVER Running as CORP\\svc_sqlprod',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-Services.txt]
Name        : MSSQLSERVER
DisplayName : SQL Server (MSSQLSERVER)
StartMode   : Auto
State       : Running
StartName   : CORP\\svc_sqlprod`,
      },
    ],
  },

  // =========================================================================
  // SHEET 7: USERS & GROUPS
  // =========================================================================
  {
    sheetNumber: 7,
    id: 'sheet-users',
    name: 'Sheet 7: Users & Groups',
    shortName: '7. Users & Groups',
    description:
      'Local SAM accounts, privileged Local Administrators membership, account Enabled/LastLogon posture, and Domain Controller vs. member server query scoping.',
    commands: [
      'Get-LocalUser',
      'Get-LocalGroup',
      'Get-LocalGroupMember',
      'net localgroup Administrators',
      'Get-ADUser / Get-ADGroupMember (Strictly on AD Domain Controllers ONLY)',
    ],
    rawFiles: ['*-Get_LocalUser.txt', '*-Net_User.txt'],
    sampleColumns: [
      { key: 'scope', label: 'Scope (Local SAM vs AD)' },
      { key: 'username', label: 'Username (SAMAccountName)' },
      { key: 'enabled', label: 'Enabled & Last Logon' },
      { key: 'group', label: 'Group Membership' },
      { key: 'principalType', label: 'Member Principal Type' },
    ],
    sampleRows: [
      {
        scope: 'Local SAM',
        username: 'SRV-PROD-01\\Administrator',
        enabled: 'Enabled: True · LastLogon: 2026-11-10',
        group: 'Administrators',
        principalType: 'Local User',
      },
      {
        scope: 'AD Domain Member',
        username: 'CORP\\SQL_Admins',
        enabled: 'Nested Domain Group',
        group: 'Administrators',
        principalType: 'Domain Security Group',
      },
      {
        scope: 'Local SAM',
        username: 'SRV-PROD-01\\svc_backup_local',
        enabled: 'Enabled: False · Password Never Expires',
        group: 'Backup Operators',
        principalType: 'Local User',
      },
    ],
    headers: [
      {
        id: 's7-user',
        reportName: 'Users & Groups',
        mainCategory: 'Accounts',
        reportColumnName: 'Username / Scope (Local SAM vs AD) / Enabled / LastLogon / PwdSet',
        rawLogField: 'Name, Enabled, LastLogon, PasswordLastSet, PasswordExpires',
        command: 'Get-LocalUser | Select Name, Enabled, LastLogon, PasswordLastSet, PasswordExpires',
        rawFileName: 'SRV-PROD-01-Get_LocalUser.txt',
        transformationLogic: 'Never run unscoped Get-ADUser -Filter * on member servers; tag Scope = "Local SAM" vs "AD Domain (DC Only)"',
        drillDownTarget: 'SecOps Privileged Access Audit',
        clientInsight: 'SecOps: Flags stale enabled accounts with Password Never Expires and stops accidental AD overload.',
        sampleValue: 'Administrator (Local SAM) · Enabled=True · LastLogon=2026-11-10',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-Get_LocalUser.txt]
Name             Enabled  LastLogon            PasswordLastSet      PasswordExpires
----             -------  ---------            ---------------      ---------------
Administrator    True     11/10/2026 08:12:41  01/15/2026 11:00:00  None
Guest            False                         
svc_backup_local False    05/02/2025 14:20:09  05/02/2025 14:20:09  None`,
      },
      {
        id: 's7-grp',
        reportName: 'Users & Groups',
        mainCategory: 'Privilege Groups',
        reportColumnName: 'Group Name / Member Principal / PrincipalSource',
        rawLogField: 'GroupName, Name, ObjectClass, PrincipalSource',
        command: 'Get-LocalGroupMember -Group "Administrators" ; net localgroup Administrators',
        rawFileName: 'SRV-PROD-01-Net_User.txt',
        transformationLogic: 'Join M:N Group Membership bridge via User_ID + Group_ID; highlight Domain Groups nested inside Local Administrators',
        drillDownTarget: 'Layer 4 lsass.exe Security Boundary',
        clientInsight: 'SecOps: Reveals shadow domain admins; note that group membership alone does not prove active SSH/RDP logon rights.',
        sampleValue: 'Administrators <- CORP\\SQL_Admins (ActiveDirectory Security Group)',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-Net_User.txt]
ObjectClass Name                      PrincipalSource
----------- ----                      ---------------
User        SRV-PROD-01\\Administrator Local
Group       CORP\\Domain Admins        ActiveDirectory
Group       CORP\\SQL_Admins           ActiveDirectory`,
      },
    ],
  },

  // =========================================================================
  // SHEET 8: OS LICENSE
  // =========================================================================
  {
    sheetNumber: 8,
    id: 'sheet-license',
    name: 'Sheet 8: OS License',
    shortName: '8. OS License',
    description:
      'Windows technical activation state filtered strictly by the Windows OS ApplicationId (excluding Office/other SKUs), activation channel (KMS/MAK/OEM), and grace period.',
    commands: [
      'Get-CimInstance SoftwareLicensingProduct -Filter "ApplicationID=\'55c92734-d682-4d71-983e-d6ec3f16059f\' AND PartialProductKey IS NOT NULL"',
      'cscript //nologo C:\\Windows\\System32\\slmgr.vbs /dlv',
    ],
    rawFiles: ['*-License_Info.txt'],
    sampleColumns: [
      { key: 'edition', label: 'OS Edition & AppID Filter' },
      { key: 'status', label: 'LicenseStatus Code' },
      { key: 'channel', label: 'Activation Channel' },
      { key: 'key', label: 'Partial Product Key' },
      { key: 'grace', label: 'Grace Remaining & Caveat' },
    ],
    sampleRows: [
      {
        edition: 'Windows Server 2022 Datacenter (VOLUME_KMSCLIENT)',
        status: '1 — Licensed',
        channel: 'KMS (kms01.corp.local:1688)',
        key: '***** - V3W4X',
        grace: '179 Days Renewal · Check Core/CAL Compliance Separately',
      },
    ],
    headers: [
      {
        id: 's8-lic',
        reportName: 'OS License',
        mainCategory: 'OS Activation',
        reportColumnName: 'OS Edition / LicenseStatus / Channel / Partial Key / Grace',
        rawLogField: 'Description, LicenseStatus, ProductKeyChannel, PartialProductKey, GracePeriodRemaining',
        command: 'Get-CimInstance SoftwareLicensingProduct (AppID 55c92734-d682-4d71-983e-d6ec3f16059f) ; slmgr.vbs /dlv',
        rawFileName: 'SRV-PROD-01-License_Info.txt',
        transformationLogic: 'Decode LicenseStatus (1=Licensed, 0=Unlicensed, 2=OOBGrace, 5=Notification); Minutes -> Days = Grace / 1440',
        drillDownTarget: 'Sheet 1 OS Activation Status',
        drillDownSheet: 1,
        clientInsight: 'FinOps: Technical KMS activation proves Windows was activated, NOT that Microsoft physical core minimums or Client Access Licenses (CALs) are legally compliant.',
        sampleValue: 'Datacenter · 1 (Licensed) · KMS · Key V3W4X · 179 Days',
        syntheticSnippet: `[SYNTHETIC SAMPLE: SRV-PROD-01-License_Info.txt]
Name                 : Windows(R), ServerDatacenter edition
ApplicationId        : 55c92734-d682-4d71-983e-d6ec3f16059f
Description          : Windows(R) Operating System, VOLUME_KMSCLIENT channel
PartialProductKey    : V3W4X
LicenseStatus        : 1 (Licensed)
GracePeriodRemaining : 257760 (minutes -> 179.0 days)
KeyManagementServiceMachine : kms01.corp.local:1688`,
      },
    ],
  },
];
