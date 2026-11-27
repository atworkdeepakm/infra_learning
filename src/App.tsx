import { useCallback, useEffect, useState } from 'react';
import { DATACENTER_DEVICES } from './data/datacenter';
import {
  AppSection,
  DataCenterDevice,
  DepthLevel,
  DeviceInspectionData,
  StorageProtocol,
} from './types/infra';
import { TopNav } from './components/Layout/TopNav';
import { DataCenterCanvas } from './components/DataCenterMap/DataCenterCanvas';
import { InventoryDrawer } from './components/DataCenterMap/InventoryDrawer';
import { WindowsServerWorkbench } from './components/WindowsWorkbench/WindowsServerWorkbench';
import { SimpleObjectModelView } from './components/ObjectModels/SimpleObjectModelView';

export function App() {
  const [section, setSection] = useState<AppSection>('datacenter');
  const [depth, setDepth] = useState<DepthLevel>(2);
  const [storageProtocol, setStorageProtocol] = useState<StorageProtocol>('fc');
  const [zoomedWindows, setZoomedWindows] = useState<boolean>(false);
  const [inspectedDevice, setInspectedDevice] = useState<DeviceInspectionData | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  const handleSelectDataCenterDevice = useCallback(
    (drillDownId: string, device: DataCenterDevice) => {
      if (drillDownId === 'windows-server' || device.isFullDeepDive) {
        setZoomedWindows(true);
        setSelectedDeviceId(null);
        setInspectedDevice(null);
      } else {
        setSelectedDeviceId(device.id);
        setInspectedDevice(device);
      }
    },
    []
  );

  const handleBackToDataCenter = useCallback(() => {
    setZoomedWindows(false);
    setSelectedDeviceId(null);
    setInspectedDevice(null);
  }, []);

  const handleSearchSelectDevice = useCallback((device: DataCenterDevice) => {
    setSection('datacenter');
    if (device.isFullDeepDive) {
      setZoomedWindows(true);
      setSelectedDeviceId(null);
      setInspectedDevice(null);
    } else {
      setZoomedWindows(false);
      setSelectedDeviceId(device.id);
      setInspectedDevice(device);
    }
  }, []);

  // Keyboard navigation: Esc closes drawer or exits Windows Workbench; / focuses search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        if (inspectedDevice) {
          setInspectedDevice(null);
        } else if (zoomedWindows) {
          handleBackToDataCenter();
        }
      } else if (e.key === '/' && section === 'datacenter') {
        e.preventDefault();
        document.getElementById('infraatlas-search')?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackToDataCenter, inspectedDevice, section, zoomedWindows]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b0f19] text-slate-100">
      <TopNav
        section={section}
        depth={depth}
        storageProtocol={storageProtocol}
        activeDrillDown={
          zoomedWindows
            ? {
                id: 'windows-server',
                title: 'Windows Server (SRV-PROD-01.corp.local)',
                breadcrumbZone: 'Compute',
              }
            : null
        }
        devices={DATACENTER_DEVICES}
        onChangeSection={setSection}
        onChangeDepth={setDepth}
        onChangeStorageProtocol={setStorageProtocol}
        onBackToDataCenter={handleBackToDataCenter}
        onSearchSelectDevice={handleSearchSelectDevice}
      />

      {section === 'datacenter' ? (
        zoomedWindows ? (
          <WindowsServerWorkbench
            storageProtocol={storageProtocol}
            onChangeStorageProtocol={setStorageProtocol}
          />
        ) : (
          <>
            <DataCenterCanvas
              depth={depth}
              storageProtocol={storageProtocol}
              selectedDeviceId={selectedDeviceId}
              inspectorOpen={Boolean(inspectedDevice)}
              onDrillIntoComponent={handleSelectDataCenterDevice}
              onClearSelection={() => {
                setSelectedDeviceId(null);
                setInspectedDevice(null);
              }}
            />

            <InventoryDrawer
              device={inspectedDevice}
              depth={depth}
              onClose={() => {
                setInspectedDevice(null);
                setSelectedDeviceId(null);
              }}
            />
          </>
        )
      ) : (
        <SimpleObjectModelView />
      )}
    </div>
  );
}

export default App;
