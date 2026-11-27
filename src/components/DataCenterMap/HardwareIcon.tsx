import React from 'react';
import {
  Cloud,
  Cpu,
  Database,
  Flame,
  HardDrive,
  Layers,
  Monitor,
  Network,
  Router,
  Server,
  Shield,
  Terminal,
} from 'lucide-react';
import { HardwareIconKey } from '../../types/infra';

export const HardwareIcon: React.FC<{ iconKey: HardwareIconKey; className?: string }> = ({
  iconKey,
  className = 'h-4 w-4',
}) => {
  switch (iconKey) {
    case 'windows':
    case 'linux':
      return <Server className={className} />;
    case 'vmware':
    case 'hyperv':
    case 'layers':
      return <Layers className={className} />;
    case 'tor-switch':
    case 'san-switch':
    case 'nic':
      return <Network className={className} />;
    case 'router':
      return <Router className={className} />;
    case 'firewall':
      return <Flame className={className} />;
    case 'san-array':
    case 'nas':
    case 'disk':
    case 'dedup-vault':
      return <HardDrive className={className} />;
    case 'backup-server':
    case 'database':
      return <Database className={className} />;
    case 'storage-node':
      return <Monitor className={className} />;
    case 'ad-dc':
    case 'shield':
      return <Shield className={className} />;
    case 'm365-cloud':
      return <Cloud className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'terminal':
      return <Terminal className={className} />;
    default:
      return <Server className={className} />;
  }
};
