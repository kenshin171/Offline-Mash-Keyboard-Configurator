export {};

declare global {
  interface HIDReportItem {
    isAbsolute?: boolean;
    isArray?: boolean;
    isBufferedBytes?: boolean;
    isConstant?: boolean;
    isLinear?: boolean;
    isRange?: boolean;
    isVolatile?: boolean;
    hasNull?: boolean;
    hasPreferredState?: boolean;
    wrap?: boolean;
    usages?: number[];
    usageMinimum?: number;
    usageMaximum?: number;
    reportSize: number;
    reportCount: number;
    unitExponent?: number;
    unitSystem?: string;
    unitFactorLengthExponent?: number;
    unitFactorMassExponent?: number;
    unitFactorTimeExponent?: number;
    unitFactorTemperatureExponent?: number;
    unitFactorCurrentExponent?: number;
    unitFactorLuminousIntensityExponent?: number;
    logicalMinimum?: number;
    logicalMaximum?: number;
    physicalMinimum?: number;
    physicalMaximum?: number;
    strings?: string[];
  }

  interface HIDReportInfo {
    reportId: number;
    items: HIDReportItem[];
  }

  interface HIDCollectionInfo {
    usagePage: number;
    usage: number;
    type?: number;
    children?: HIDCollectionInfo[];
    inputReports?: HIDReportInfo[];
    outputReports?: HIDReportInfo[];
    featureReports?: HIDReportInfo[];
  }

  interface HIDInputReportEvent extends Event {
    readonly device: HIDDevice;
    readonly reportId: number;
    readonly data: DataView;
  }

  interface HIDConnectionEvent extends Event {
    readonly device: HIDDevice;
  }

  interface HIDDevice extends EventTarget {
    readonly opened: boolean;
    readonly vendorId: number;
    readonly productId: number;
    readonly productName: string;
    readonly collections: HIDCollectionInfo[];
    open(): Promise<void>;
    close(): Promise<void>;
    forget?(): Promise<void>;
    sendReport(reportId: number, data: BufferSource): Promise<void>;
    sendFeatureReport(reportId: number, data: BufferSource): Promise<void>;
    receiveFeatureReport(reportId: number): Promise<DataView>;
    addEventListener(
      type: 'inputreport',
      listener: (event: HIDInputReportEvent) => void,
      options?: boolean | AddEventListenerOptions,
    ): void;
    addEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions,
    ): void;
    removeEventListener(
      type: 'inputreport',
      listener: (event: HIDInputReportEvent) => void,
      options?: boolean | EventListenerOptions,
    ): void;
    removeEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | EventListenerOptions,
    ): void;
  }

  interface HIDDeviceFilter {
    vendorId?: number;
    productId?: number;
    usagePage?: number;
    usage?: number;
  }

  interface HID extends EventTarget {
    getDevices(): Promise<HIDDevice[]>;
    requestDevice(options: { filters: HIDDeviceFilter[] }): Promise<HIDDevice[]>;
    addEventListener(
      type: 'connect' | 'disconnect',
      listener: (event: HIDConnectionEvent) => void,
      options?: boolean | AddEventListenerOptions,
    ): void;
    removeEventListener(
      type: 'connect' | 'disconnect',
      listener: (event: HIDConnectionEvent) => void,
      options?: boolean | EventListenerOptions,
    ): void;
  }

  interface USBTransferInResult {
    readonly data?: DataView;
    readonly status: 'ok' | 'stall' | 'babble';
  }

  interface USBTransferOutResult {
    readonly bytesWritten: number;
    readonly status: 'ok' | 'stall' | 'babble';
  }

  interface USBConfiguration {
    readonly configurationValue: number;
  }

  interface USBDevice {
    readonly vendorId: number;
    readonly productId: number;
    readonly productName?: string;
    readonly manufacturerName?: string;
    readonly serialNumber?: string;
    readonly opened: boolean;
    readonly configuration: USBConfiguration | null;
    open(): Promise<void>;
    close(): Promise<void>;
    selectConfiguration(configurationValue: number): Promise<void>;
    claimInterface(interfaceNumber: number): Promise<void>;
    releaseInterface(interfaceNumber: number): Promise<void>;
    clearHalt(direction: 'in' | 'out', endpointNumber: number): Promise<void>;
    transferIn(endpointNumber: number, length: number): Promise<USBTransferInResult>;
    transferOut(endpointNumber: number, data: BufferSource): Promise<USBTransferOutResult>;
  }

  interface USBDeviceFilter {
    vendorId?: number;
    productId?: number;
    classCode?: number;
    subclassCode?: number;
    protocolCode?: number;
    serialNumber?: string;
  }

  interface USB {
    getDevices(): Promise<USBDevice[]>;
    requestDevice(options: { filters: USBDeviceFilter[] }): Promise<USBDevice>;
  }

  interface Navigator {
    readonly hid?: HID;
    readonly usb?: USB;
  }

  interface DesktopBridge {
    getInfo(): Promise<{
      platform: string;
      arch: string;
      version: string;
      isPackaged: boolean;
    }>;
    setExcludedHidIds(ids: string[]): Promise<void>;
  }

  interface Window {
    mashDesktop?: DesktopBridge;
  }
}
