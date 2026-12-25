import { createContext, useContext, useState, useEffect } from 'react';
import { DEFAULT_TENANT_SLUG, TENANTS } from '../data/mockData';

const STORAGE_KEY = 'foodcraft_tenant_info_nirmal_v1';

const TenantContext = createContext(null);

export function TenantProvider({ children }) {
  const baseTenant = TENANTS.find((t) => t.slug === DEFAULT_TENANT_SLUG) || TENANTS[0];

  const [editableInfo, setEditableInfo] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...baseTenant.editableInfo, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage errors
    }
    return baseTenant.editableInfo;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(editableInfo));
    } catch {
      // Ignore storage errors
    }
  }, [editableInfo]);

  const updateEditableInfo = (patch) => {
    setEditableInfo((prev) => ({ ...prev, ...patch }));
  };

  const resetEditableInfo = () => {
    setEditableInfo(baseTenant.editableInfo);
  };

  const tenant = {
    ...baseTenant,
    editableInfo,
  };

  return (
    <TenantContext.Provider
      value={{
        tenant,
        tenants: TENANTS,
        updateEditableInfo,
        resetEditableInfo,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const ctx = useContext(TenantContext);
  if (!ctx) {
    throw new Error('useTenant must be used inside TenantProvider');
  }
  return ctx;
}
