import { SimpleObjectModelGraph } from '../types/infra';

export const SIMPLE_OBJECT_MODELS: SimpleObjectModelGraph[] = [
  // =========================================================================
  // 1. WINDOWS SERVER (COMPLETE — ALL 21 ENTITIES & EXACT JOIN KEYS)
  // =========================================================================
  {
    id: 'windows-server',
    name: 'Windows Server (Complete)',
    shortName: 'Windows Server (Complete)',
    domain: 'compute',
    isComplete: true,
    summary: 'Complete 21-entity relational graph for SRV-PROD-01 (PK: FQDN + Serial/UUID) with exact join keys & cardinality.',
    canvasWidth: 1360,
    canvasHeight: 760,
    nodes: [
      { id: 'srv', label: 'Server', category: 'compute', x: 140, y: 380, primaryKey: 'FQDN + Serial/UUID', whatItIs: 'Root server record (Primary Key: FQDN + BIOS Serial + System UUID).' },

      // Top Branch: OS & Compute Hierarchy + RAM + Pagefile
      { id: 'os', label: 'OS & Time', category: 'compute', x: 350, y: 76, whatItIs: 'OS Edition, Build, Uptime Days & w32tm NTP source.' },
      { id: 'cpu', label: 'CPU Socket', category: 'compute', x: 560, y: 76, whatItIs: 'Physical processor socket installed on the motherboard.' },
      { id: 'cores', label: 'CPU Cores', category: 'compute', x: 800, y: 76, whatItIs: 'Physical cores per socket (licensing anchor for Windows/SQL).' },
      { id: 'threads', label: 'Logical Threads', category: 'compute', x: 1080, y: 76, whatItIs: 'OS-visible logical processors.' },
      { id: 'ram', label: 'RAM DIMM', category: 'compute', x: 420, y: 174, whatItIs: 'Physical memory module (BankLabel, Capacity, Speed vs ConfiguredClock).' },
      { id: 'pagefile', label: 'Pagefile', category: 'compute', x: 690, y: 174, whatItIs: 'Disk-backed virtual memory file (pagefile.sys).' },

      // Storage Stack
      { id: 'hba', label: 'HBA Port', category: 'storage', x: 400, y: 284, whatItIs: 'PCIe Fibre Channel / iSCSI initiator port (PortWWN / NodeWWN).' },
      { id: 'mpio', label: 'MPIO', category: 'storage', x: 650, y: 284, whatItIs: 'Multipath I/O driver merging dual SAN paths into one block disk.' },
      { id: 'pdisk', label: 'Physical Disk / LUN', category: 'storage', x: 920, y: 284, whatItIs: 'Raw block disk (\\\\.\\PHYSICALDRIVE#) matched by NAA UniqueId.' },
      { id: 'lvol', label: 'Logical Volume', category: 'storage', x: 1200, y: 284, whatItIs: 'Formatted NTFS/ReFS drive letter or folder mount (E:\\SQLData\\).' },

      // Network Stack
      { id: 'nic', label: 'NIC', category: 'network', x: 400, y: 404, whatItIs: 'Physical Ethernet adapter identified by normalized MACAddress.' },
      { id: 'ip', label: 'IP Config', category: 'network', x: 650, y: 404, whatItIs: 'IPv4/Subnet/Gateway/DNS binding on an interface.' },
      { id: 'sock', label: 'Active Socket', category: 'network', x: 920, y: 404, whatItIs: 'LISTENING or ESTABLISHED TCP/UDP socket from netstat -anbo.' },
      { id: 'proc', label: 'Running Process', category: 'compute', x: 1200, y: 404, whatItIs: 'Running OS executable (sqlservr.exe, w3wp.exe) matched by Owning PID.' },

      // Software, Services, Identity & License
      { id: 'sw', label: 'Installed Software', category: 'identity', x: 370, y: 516, whatItIs: 'Application entry from 64-bit + WOW6432Node Uninstall hives.' },
      { id: 'svc', label: 'Windows Service', category: 'identity', x: 630, y: 516, whatItIs: 'Background daemon service name, startup mode, and logon account.' },
      { id: 'lic', label: 'OS License', category: 'identity', x: 890, y: 516, whatItIs: 'Windows SoftwareLicensingProduct technical activation state.' },

      { id: 'usr', label: 'User Account', category: 'identity', x: 400, y: 646, whatItIs: 'Local SAM user account (or AD user on Domain Controllers).' },
      { id: 'gm', label: 'Group Membership', category: 'identity', x: 740, y: 646, whatItIs: 'Many-to-Many bridge entity linking Users and Security Groups.' },
      { id: 'grp', label: 'Security Group', category: 'identity', x: 1080, y: 646, whatItIs: 'Local Administrators / privileged security group.' },
    ],
    edges: [
      { id: 'we1', from: 'srv', to: 'os', joinKey: 'ServerName', cardinality: '1:1', curve: -24 },
      { id: 'we2', from: 'srv', to: 'cpu', joinKey: 'ServerName', cardinality: '1:N', curve: -45 },
      { id: 'we3', from: 'cpu', to: 'cores', joinKey: 'CPU_ID', cardinality: '1:N' },
      { id: 'we4', from: 'cores', to: 'threads', joinKey: 'Core_ID', cardinality: '1:N' },
      { id: 'we5', from: 'srv', to: 'ram', joinKey: 'ServerName', cardinality: '1:N', curve: -18 },
      { id: 'we6', from: 'srv', to: 'pagefile', joinKey: 'ServerName', cardinality: '1:N', curve: -32 },

      { id: 'we7', from: 'srv', to: 'hba', joinKey: 'ServerName', cardinality: '1:N' },
      { id: 'we8', from: 'hba', to: 'mpio', joinKey: 'PortWWN / NodeWWN', cardinality: '1:N' },
      { id: 'we9', from: 'mpio', to: 'pdisk', joinKey: 'DeviceID', cardinality: '1:1' },
      { id: 'we10', from: 'pdisk', to: 'lvol', joinKey: 'DiskNumber', cardinality: '1:N' },

      { id: 'we11', from: 'srv', to: 'nic', joinKey: 'ServerName', cardinality: '1:N' },
      { id: 'we12', from: 'nic', to: 'ip', joinKey: 'MACAddress', cardinality: '1:N' },
      { id: 'we13', from: 'ip', to: 'sock', joinKey: 'LocalAddress:Port', cardinality: '1:N' },
      { id: 'we14', from: 'sock', to: 'proc', joinKey: 'Owning PID', cardinality: 'N:1' },

      { id: 'we15', from: 'srv', to: 'sw', joinKey: 'ServerName', cardinality: '1:N', curve: 14 },
      { id: 'we16', from: 'srv', to: 'svc', joinKey: 'ServerName', cardinality: '1:N', curve: 32 },
      { id: 'we17', from: 'srv', to: 'lic', joinKey: 'ServerName', cardinality: '1:N', curve: 54 },

      { id: 'we18', from: 'srv', to: 'usr', joinKey: 'ServerName', cardinality: '1:N', curve: 32 },
      { id: 'we19', from: 'usr', to: 'gm', joinKey: 'User_ID', cardinality: 'M:N' },
      { id: 'we20', from: 'grp', to: 'gm', joinKey: 'Group_ID', cardinality: 'M:N' },
      { id: 'we21', from: 'srv', to: 'grp', joinKey: 'ServerName', cardinality: '1:N', curve: 92 },
    ],
  },

  // =========================================================================
  // 2. VMWARE VSPHERE (STARTER GRAPH)
  // =========================================================================
  {
    id: 'vmware-vsphere',
    name: 'VMware vSphere',
    shortName: 'VMware vSphere',
    domain: 'compute',
    summary: 'vCenter -> Cluster -> ESXi Host -> VMs, VMDK -> Datastore -> SAN LUN & vSwitch topology.',
    canvasWidth: 1180,
    canvasHeight: 700,
    nodes: [
      { id: 'vc', label: 'vCenter', category: 'identity', x: 110, y: 200, whatItIs: 'Central vSphere management plane.' },
      { id: 'cl', label: 'Cluster', category: 'compute', x: 300, y: 200, whatItIs: 'HA/DRS compute cluster grouping ESXi hosts.' },
      { id: 'esx', label: 'ESXi Host', category: 'compute', x: 500, y: 200, whatItIs: 'Bare-metal Type-1 hypervisor server.' },
      { id: 'vmk', label: 'vMotion (vmk1)', category: 'network', x: 500, y: 70, whatItIs: 'VMkernel interface carrying live migration traffic.' },

      { id: 'vm', label: 'VM', category: 'compute', x: 730, y: 150, whatItIs: 'Guest virtual machine running on an ESXi host.' },
      { id: 'vcpu', label: 'vCPU', category: 'compute', x: 960, y: 65, whatItIs: 'Virtual processor cores assigned to the VM.' },
      { id: 'vram', label: 'vRAM', category: 'compute', x: 1070, y: 145, whatItIs: 'Virtual memory allocation for the VM.' },
      { id: 'snap', label: 'Snapshot', category: 'backup', x: 960, y: 225, whatItIs: 'Point-in-time delta state linked to the VM.' },

      { id: 'vmdk', label: 'VMDK', category: 'storage', x: 730, y: 340, whatItIs: 'Virtual disk file attached to a guest VM.' },
      { id: 'ds', label: 'Datastore', category: 'storage', x: 500, y: 340, whatItIs: 'VMFS or NFS logical storage container.' },
      { id: 'lun', label: 'SAN LUN', category: 'storage', x: 260, y: 340, whatItIs: 'Shared block LUN backed by an enterprise array.' },
      { id: 'vmhba', label: 'vmhba', category: 'storage', x: 260, y: 200, whatItIs: 'ESXi physical FC/iSCSI host bus adapter.' },

      { id: 'vnic', label: 'vNIC', category: 'network', x: 730, y: 530, whatItIs: 'Virtual Ethernet NIC inside the guest VM.' },
      { id: 'pg', label: 'dvPort / Port Group', category: 'network', x: 500, y: 530, whatItIs: 'VLAN-tagged network port group policy.' },
      { id: 'vsw', label: 'vSwitch (vSS/vDS)', category: 'network', x: 280, y: 530, whatItIs: 'Virtual switch connecting VMs to physical NICs.' },
      { id: 'vmnic', label: 'vmnic', category: 'network', x: 110, y: 400, whatItIs: 'Physical uplink Ethernet port on ESXi.' },
    ],
    edges: [
      { id: 'v1', from: 'vc', to: 'cl', joinKey: 'Cluster_Name', cardinality: '1:N' },
      { id: 'v2', from: 'cl', to: 'esx', joinKey: 'Host_Name', cardinality: '1:N' },
      { id: 'v3', from: 'esx', to: 'vmk', joinKey: 'Host_Name', cardinality: '1:N' },
      { id: 'v4', from: 'esx', to: 'vmhba', joinKey: 'Host_Name', cardinality: '1:N' },
      { id: 'v5', from: 'esx', to: 'vsw', joinKey: 'Host_Name', cardinality: '1:N', curve: -45 },
      { id: 'v6', from: 'esx', to: 'vmnic', joinKey: 'Host_Name', cardinality: '1:N', curve: -80 },
      { id: 'v7', from: 'esx', to: 'vm', joinKey: 'VMname', cardinality: '1:N' },
      { id: 'v8', from: 'vm', to: 'vcpu', joinKey: 'VMname', cardinality: '1:N' },
      { id: 'v9', from: 'vm', to: 'vram', joinKey: 'VMname', cardinality: '1:1' },
      { id: 'v10', from: 'vm', to: 'snap', joinKey: 'VMname', cardinality: '1:N' },
      { id: 'v11', from: 'vm', to: 'vmdk', joinKey: 'VMname', cardinality: '1:N' },
      { id: 'v12', from: 'vm', to: 'vnic', joinKey: 'VMname', cardinality: '1:N', curve: 40 },
      { id: 'v13', from: 'vmdk', to: 'ds', joinKey: 'Datastore_Name', cardinality: 'N:1' },
      { id: 'v14', from: 'ds', to: 'lun', joinKey: 'NAA_ID', cardinality: 'M:N' },
      { id: 'v15', from: 'vmhba', to: 'lun', joinKey: 'NAA_ID', cardinality: 'M:N' },
      { id: 'v16', from: 'vnic', to: 'pg', joinKey: 'Portgroup_Name', cardinality: 'N:1' },
      { id: 'v17', from: 'pg', to: 'vsw', joinKey: 'vSwitch_Name', cardinality: 'N:1' },
      { id: 'v18', from: 'vsw', to: 'vmnic', joinKey: 'vmnic_ID', cardinality: 'M:N' },
    ],
  },

  // =========================================================================
  // 3. SAN STORAGE ARRAY
  // =========================================================================
  {
    id: 'storage-array',
    name: 'SAN Storage Array',
    shortName: 'SAN Storage Array',
    domain: 'storage',
    summary: 'Storage Array -> Controllers, Space, Volumes -> LUN Masking Connection -> Hosts & SAN Zoning.',
    canvasWidth: 1180,
    canvasHeight: 680,
    nodes: [
      { id: 'sa', label: 'Storage Array', category: 'storage', x: 160, y: 250, whatItIs: 'Root enterprise SAN array chassis.' },
      { id: 'sact', label: 'Controllers', category: 'storage', x: 160, y: 80, whatItIs: 'Dual active/active storage processors (CT0/CT1).' },
      { id: 'sasp', label: 'Array Space', category: 'storage', x: 390, y: 80, whatItIs: 'Raw, usable, and post-dedup effective pool capacity.' },
      { id: 'satp', label: 'Target Port', category: 'storage', x: 390, y: 420, whatItIs: 'Front-end FC or iSCSI target portal on the array.' },
      { id: 'savol', label: 'Storage Volume', category: 'storage', x: 430, y: 250, whatItIs: 'Logical block LUN carved from the storage pool.' },
      { id: 'sasnap', label: 'Snapshot', category: 'backup', x: 670, y: 90, whatItIs: 'Zero-copy point-in-time volume snapshot.' },
      { id: 'sapg', label: 'Protection Group', category: 'backup', x: 870, y: 90, whatItIs: 'Replication policy grouping volumes.' },
      { id: 'sarep', label: 'Replication', category: 'backup', x: 1060, y: 90, whatItIs: 'Async/Sync DR replication target link.' },
      { id: 'saconn', label: 'Connection', category: 'identity', x: 700, y: 250, whatItIs: 'LUN masking table linking a Volume to Hosts.' },
      { id: 'sahost', label: 'Host', category: 'compute', x: 960, y: 250, whatItIs: 'Registered compute server accessing the LUN.' },
      { id: 'sahg', label: 'Host Group', category: 'compute', x: 960, y: 380, whatItIs: 'Cluster host group sharing masked LUNs.' },
      { id: 'sasw', label: 'SAN Switch', category: 'storage', x: 640, y: 500, whatItIs: 'Fibre Channel fabric switch enforcing zones.' },
      { id: 'sainit', label: 'Initiator WWN', category: 'compute', x: 960, y: 500, whatItIs: 'Compute server HBA WWPN registered on the fabric.' },
    ],
    edges: [
      { id: 's1', from: 'sa', to: 'sact', joinKey: 'Serial Number', cardinality: '1:N' },
      { id: 's2', from: 'sa', to: 'sasp', joinKey: 'Array Name', cardinality: '1:1' },
      { id: 's3', from: 'sa', to: 'satp', joinKey: 'Array Name', cardinality: '1:N' },
      { id: 's4', from: 'sa', to: 'savol', joinKey: 'Array Name', cardinality: '1:N' },
      { id: 's5', from: 'savol', to: 'sasnap', joinKey: 'Volume Name', cardinality: '1:N' },
      { id: 's6', from: 'savol', to: 'sapg', joinKey: 'Volume Name', cardinality: 'M:N', curve: -20 },
      { id: 's7', from: 'sapg', to: 'sarep', joinKey: 'Policy', cardinality: '1:N' },
      { id: 's8', from: 'savol', to: 'saconn', joinKey: 'Volume Serial', cardinality: '1:N' },
      { id: 's9', from: 'saconn', to: 'sahost', joinKey: 'LUN ID', cardinality: 'N:1' },
      { id: 's10', from: 'saconn', to: 'sahg', joinKey: 'HostGroup Name', cardinality: 'N:1' },
      { id: 's11', from: 'satp', to: 'sasw', joinKey: 'Target WWN', cardinality: 'M:N' },
      { id: 's12', from: 'sasw', to: 'sainit', joinKey: 'SAN Zoning', cardinality: 'M:N' },
      { id: 's13', from: 'sahost', to: 'sainit', joinKey: 'Host Name', cardinality: '1:N' },
    ],
  },

  // =========================================================================
  // 4. ENTERPRISE BACKUP
  // =========================================================================
  {
    id: 'enterprise-backup',
    name: 'Enterprise Backup',
    shortName: 'Enterprise Backup',
    domain: 'backup',
    summary: 'Control Server -> Policies/Workflows/Actions & Protected Clients -> Storage Nodes/Devices -> Pools -> Volumes.',
    canvasWidth: 1180,
    canvasHeight: 700,
    nodes: [
      { id: 'bksrv', label: 'Backup Server', category: 'identity', x: 140, y: 310, whatItIs: 'Central backup management control plane (:9090).' },
      { id: 'bklic', label: 'Licenses', category: 'identity', x: 140, y: 110, whatItIs: 'Capacity and client software entitlements.' },
      { id: 'bkcl', label: 'Protected Clients', category: 'compute', x: 430, y: 110, whatItIs: 'Physical servers and hosts protected by backup.' },
      { id: 'bkvm', label: 'VMware VMs', category: 'compute', x: 740, y: 70, whatItIs: 'Virtual machines backed up via VADP snapshots.' },
      { id: 'bkss', label: 'Save Sets', category: 'backup', x: 740, y: 165, whatItIs: 'Point-in-time recoverable backup save sets.' },
      { id: 'bkpol', label: 'Protection Policies', category: 'identity', x: 430, y: 310, whatItIs: 'Top-level SLA policies governing backup retention.' },
      { id: 'bkwf', label: 'Workflows', category: 'identity', x: 660, y: 310, whatItIs: 'Orchestration pipelines inside a protection policy.' },
      { id: 'bkact', label: 'Actions', category: 'identity', x: 890, y: 310, whatItIs: 'Backup, clone, or replication action step.' },
      { id: 'bkjob', label: 'Backup Jobs', category: 'backup', x: 1050, y: 185, whatItIs: 'Executed backup run status and bytes transferred.' },
      { id: 'bksn', label: 'Storage Nodes', category: 'backup', x: 430, y: 510, whatItIs: 'Data-plane mover / vProxy servers.' },
      { id: 'bkdev', label: 'Backup Devices', category: 'backup', x: 660, y: 510, whatItIs: 'Configured DD Boost or disk target devices.' },
      { id: 'bkpool', label: 'Media Pools', category: 'storage', x: 890, y: 510, whatItIs: 'Logical retention pools grouping backup volumes.' },
      { id: 'bkvol', label: 'Volumes', category: 'storage', x: 1070, y: 510, whatItIs: 'Physical target volumes holding deduplicated blocks.' },
    ],
    edges: [
      { id: 'b1', from: 'bksrv', to: 'bklic', joinKey: 'hostname', cardinality: '1:N' },
      { id: 'b2', from: 'bksrv', to: 'bkcl', joinKey: 'hostname', cardinality: '1:N' },
      { id: 'b3', from: 'bksrv', to: 'bkpol', joinKey: 'hostname', cardinality: '1:N' },
      { id: 'b4', from: 'bksrv', to: 'bksn', joinKey: 'hostname', cardinality: '1:N' },
      { id: 'b5', from: 'bkcl', to: 'bkvm', joinKey: 'vmUuid', cardinality: '1:1' },
      { id: 'b6', from: 'bkcl', to: 'bkss', joinKey: 'clientHostname', cardinality: '1:N' },
      { id: 'b7', from: 'bkcl', to: 'bkjob', joinKey: 'clientHostname', cardinality: '1:N', curve: -45 },
      { id: 'b8', from: 'bkpol', to: 'bkwf', joinKey: 'policyName', cardinality: '1:N' },
      { id: 'b9', from: 'bkwf', to: 'bkact', joinKey: 'workflowName', cardinality: '1:N' },
      { id: 'b10', from: 'bkact', to: 'bkjob', joinKey: 'policy + actionName', cardinality: '1:N' },
      { id: 'b11', from: 'bkact', to: 'bkpool', joinKey: 'destinationPool', cardinality: 'N:1' },
      { id: 'b12', from: 'bksn', to: 'bkdev', joinKey: 'storageNode', cardinality: '1:N' },
      { id: 'b13', from: 'bkdev', to: 'bkpool', joinKey: 'volumePool', cardinality: 'N:1' },
      { id: 'b14', from: 'bkpool', to: 'bkvol', joinKey: 'pool', cardinality: '1:N' },
    ],
  },

  // =========================================================================
  // 5. HYPER-V
  // =========================================================================
  {
    id: 'microsoft-hyperv',
    name: 'Hyper-V',
    shortName: 'Hyper-V',
    domain: 'compute',
    summary: 'Failover Cluster -> Hyper-V Host -> Virtual Switch, CSV Storage & VMs (VHDX / Checkpoints).',
    canvasWidth: 1100,
    canvasHeight: 560,
    nodes: [
      { id: 'hcl', label: 'Cluster', category: 'identity', x: 140, y: 270, whatItIs: 'Windows Failover Cluster managing Hyper-V hosts.' },
      { id: 'hhost', label: 'Hyper-V Host', category: 'compute', x: 390, y: 270, whatItIs: 'Physical Windows Server running Hyper-V role.' },
      { id: 'hvsw', label: 'Virtual Switch', category: 'network', x: 390, y: 100, whatItIs: 'Hyper-V External/SET virtual Ethernet switch.' },
      { id: 'hcsv', label: 'CSV Storage', category: 'storage', x: 390, y: 440, whatItIs: 'Cluster Shared Volume under C:\\ClusterStorage.' },
      { id: 'hvm', label: 'VM', category: 'compute', x: 660, y: 270, whatItIs: 'Isolated Child Partition guest machine.' },
      { id: 'hcomp', label: 'vCPU / vRAM', category: 'compute', x: 930, y: 100, whatItIs: 'Allocated virtual processors and dynamic RAM.' },
      { id: 'hvhdx', label: 'VHDX Disk', category: 'storage', x: 930, y: 220, whatItIs: 'Virtual hard disk file (.vhdx) on CSV.' },
      { id: 'havhdx', label: 'AVHDX Checkpoint', category: 'backup', x: 930, y: 340, whatItIs: 'Differencing snapshot disk (.avhdx).' },
      { id: 'hvnic', label: 'vNIC', category: 'network', x: 930, y: 460, whatItIs: 'Synthetic VMBus virtual network adapter.' },
    ],
    edges: [
      { id: 'h1', from: 'hcl', to: 'hhost', joinKey: 'ClusterName', cardinality: '1:N' },
      { id: 'h2', from: 'hhost', to: 'hvsw', joinKey: 'HostName', cardinality: '1:N' },
      { id: 'h3', from: 'hhost', to: 'hcsv', joinKey: 'HostName', cardinality: 'M:N' },
      { id: 'h4', from: 'hhost', to: 'hvm', joinKey: 'HostName', cardinality: '1:N' },
      { id: 'h5', from: 'hvm', to: 'hcomp', joinKey: 'VMId', cardinality: '1:N' },
      { id: 'h6', from: 'hvm', to: 'hvhdx', joinKey: 'VMId', cardinality: '1:N' },
      { id: 'h7', from: 'hvm', to: 'havhdx', joinKey: 'VMId', cardinality: '1:N' },
      { id: 'h8', from: 'hvm', to: 'hvnic', joinKey: 'VMId', cardinality: '1:N' },
    ],
  },

  // =========================================================================
  // 6. LINUX SERVER
  // =========================================================================
  {
    id: 'linux-server',
    name: 'Linux Server',
    shortName: 'Linux Server',
    domain: 'compute',
    summary: 'Host -> OS/CPU, HBA -> Multipath -> Block Disk/LVM -> Filesystem, NIC -> Sockets -> systemd.',
    canvasWidth: 1180,
    canvasHeight: 640,
    nodes: [
      { id: 'lhost', label: 'Host', category: 'compute', x: 140, y: 300, whatItIs: 'Root Linux server identified by hostname.' },
      { id: 'los', label: 'OS / Kernel', category: 'compute', x: 360, y: 90, whatItIs: 'Distro (/etc/os-release) and kernel version (uname -r).' },
      { id: 'lcr', label: 'CPU / RAM', category: 'compute', x: 600, y: 90, whatItIs: 'Processor topology and MemAvailable RAM telemetry.' },
      { id: 'lhba', label: 'HBA', category: 'storage', x: 380, y: 240, whatItIs: 'FC host adapter under /sys/class/fc_host.' },
      { id: 'lmp', label: 'Multipath', category: 'storage', x: 600, y: 240, whatItIs: 'dm-multipath device consolidating /dev/sd* paths.' },
      { id: 'ldisk', label: 'Block Disk / LVM', category: 'storage', x: 830, y: 240, whatItIs: 'Physical/LVM volume groups and logical volumes.' },
      { id: 'lfs', label: 'Filesystem', category: 'storage', x: 1050, y: 240, whatItIs: 'Mounted XFS/ext4/NFS mount point from df -hT.' },
      { id: 'lnic', label: 'NIC', category: 'network', x: 380, y: 400, whatItIs: 'Physical or bonded (bond0) network interface.' },
      { id: 'lsock', label: 'Sockets', category: 'network', x: 640, y: 400, whatItIs: 'Listening and established network ports (ss -tulnp).' },
      { id: 'lproc', label: 'Processes / systemd', category: 'compute', x: 960, y: 400, whatItIs: 'Running systemd units and daemons.' },
      { id: 'lpkg', label: 'Packages', category: 'identity', x: 380, y: 540, whatItIs: 'Installed RPM/DPKG software packages.' },
      { id: 'lusr', label: 'Users / Groups', category: 'identity', x: 680, y: 540, whatItIs: 'Local accounts, UIDs, and sudoers access.' },
    ],
    edges: [
      { id: 'lx1', from: 'lhost', to: 'los', joinKey: 'Hostname', cardinality: '1:1' },
      { id: 'lx2', from: 'lhost', to: 'lcr', joinKey: 'Hostname', cardinality: '1:N', curve: -25 },
      { id: 'lx3', from: 'lhost', to: 'lhba', joinKey: 'Hostname', cardinality: '1:N' },
      { id: 'lx4', from: 'lhba', to: 'lmp', joinKey: 'WWPN', cardinality: '1:N' },
      { id: 'lx5', from: 'lmp', to: 'ldisk', joinKey: 'WWID', cardinality: '1:1' },
      { id: 'lx6', from: 'ldisk', to: 'lfs', joinKey: 'MountPoint', cardinality: '1:N' },
      { id: 'lx7', from: 'lhost', to: 'lnic', joinKey: 'Hostname', cardinality: '1:N' },
      { id: 'lx8', from: 'lnic', to: 'lsock', joinKey: 'MAC/IP', cardinality: '1:N' },
      { id: 'lx9', from: 'lsock', to: 'lproc', joinKey: 'PID', cardinality: 'N:1' },
      { id: 'lx10', from: 'lhost', to: 'lpkg', joinKey: 'Hostname', cardinality: '1:N' },
      { id: 'lx11', from: 'lhost', to: 'lusr', joinKey: 'Hostname', cardinality: '1:N', curve: 25 },
    ],
  },

  // =========================================================================
  // 7. M365 / INTUNE
  // =========================================================================
  {
    id: 'm365-intune',
    name: 'M365 / Intune',
    shortName: 'M365 / Intune',
    domain: 'identity',
    summary: 'Entra Tenant -> Users, Groups, License SKUs -> Managed Devices -> Compliance State & Detected Apps.',
    canvasWidth: 1120,
    canvasHeight: 580,
    nodes: [
      { id: 'ten', label: 'Entra Tenant', category: 'identity', x: 140, y: 280, whatItIs: 'Microsoft 365 / Entra ID directory tenant.' },
      { id: 'mgrp', label: 'Groups', category: 'identity', x: 420, y: 90, whatItIs: 'Security and M365 membership groups.' },
      { id: 'msku', label: 'License SKUs', category: 'identity', x: 420, y: 470, whatItIs: 'Tenant-wide M365/Intune license pools (E3/E5).' },
      { id: 'musr', label: 'Users', category: 'identity', x: 420, y: 220, whatItIs: 'Cloud or hybrid directory user accounts.' },
      { id: 'massign', label: 'Assigned Licenses', category: 'identity', x: 740, y: 430, whatItIs: 'Per-user SKU entitlements consumed.' },
      { id: 'mdev', label: 'Managed Devices', category: 'compute', x: 740, y: 220, whatItIs: 'Intune-enrolled laptops, desktops, and mobile endpoints.' },
      { id: 'mcomp', label: 'Compliance State', category: 'network', x: 1000, y: 140, whatItIs: 'BitLocker, OS patch, and conditional access compliance.' },
      { id: 'mapps', label: 'Detected Apps', category: 'compute', x: 1000, y: 310, whatItIs: 'Software titles inventoried on managed endpoints.' },
    ],
    edges: [
      { id: 'm1', from: 'ten', to: 'mgrp', joinKey: 'TenantID', cardinality: '1:N' },
      { id: 'm2', from: 'ten', to: 'musr', joinKey: 'TenantID', cardinality: '1:N' },
      { id: 'm3', from: 'ten', to: 'msku', joinKey: 'TenantID', cardinality: '1:N' },
      { id: 'm4', from: 'ten', to: 'mdev', joinKey: 'TenantID', cardinality: '1:N', curve: 35 },
      { id: 'm5', from: 'musr', to: 'mdev', joinKey: 'UPN / UserID', cardinality: '1:N' },
      { id: 'm6', from: 'musr', to: 'massign', joinKey: 'UPN / UserID', cardinality: '1:N' },
      { id: 'm7', from: 'mdev', to: 'mcomp', joinKey: 'DeviceID / Serial', cardinality: '1:1' },
      { id: 'm8', from: 'mdev', to: 'mapps', joinKey: 'DeviceID / Serial', cardinality: '1:N' },
    ],
  },
];
