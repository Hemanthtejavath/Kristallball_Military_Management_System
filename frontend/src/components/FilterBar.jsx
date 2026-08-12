import React, { useState, useEffect } from 'react';
import { Search, Filter, X } from 'lucide-react';
import api from '../services/api';

const FilterBar = ({ onFilterChange, showBaseFilter = true, showEquipmentFilter = true, showDateFilter = true, showSearch = false }) => {
  const [bases, setBases] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [filters, setFilters] = useState({
    baseId: '',
    equipmentTypeId: '',
    startDate: '',
    endDate: '',
    search: '',
  });

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        if (showBaseFilter) {
          const basesRes = await api.get('/bases');
          setBases(basesRes.data.bases || []);
        }
        if (showEquipmentFilter) {
          const equipRes = await api.get('/equipment-types');
          setEquipmentTypes(equipRes.data.equipmentTypes || []);
        }
      } catch (err) {
        console.error('Failed to load filter options:', err);
      }
    };
    fetchOptions();
  }, [showBaseFilter, showEquipmentFilter]);

  const handleChange = (field, value) => {
    const updated = { ...filters, [field]: value };
    setFilters(updated);
    onFilterChange(updated);
  };

  const clearFilters = () => {
    const cleared = { baseId: '', equipmentTypeId: '', startDate: '', endDate: '', search: '' };
    setFilters(cleared);
    onFilterChange(cleared);
  };

  const hasActiveFilters = Object.values(filters).some((v) => v !== '');

  return (
    <div className="glass-card p-4 mb-6 animate-fade-in">
      <div className="flex items-center gap-2 mb-3">
        <Filter className="w-4 h-4 text-slate-400" />
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Filters</span>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="ml-auto flex items-center gap-1 text-xs text-red-400 hover:text-red-300 transition-colors"
            id="clear-filters"
          >
            <X className="w-3 h-3" />
            Clear
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {showSearch && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search..."
              value={filters.search}
              onChange={(e) => handleChange('search', e.target.value)}
              className="input-field pl-10"
              id="filter-search"
            />
          </div>
        )}

        {showBaseFilter && (
          <select
            value={filters.baseId}
            onChange={(e) => handleChange('baseId', e.target.value)}
            className="select-field"
            id="filter-base"
          >
            <option value="">All Bases</option>
            {bases.map((base) => (
              <option key={base.id} value={base.id}>
                {base.name}
              </option>
            ))}
          </select>
        )}

        {showEquipmentFilter && (
          <select
            value={filters.equipmentTypeId}
            onChange={(e) => handleChange('equipmentTypeId', e.target.value)}
            className="select-field"
            id="filter-equipment"
          >
            <option value="">All Equipment</option>
            {equipmentTypes.map((et) => (
              <option key={et.id} value={et.id}>
                [{et.category}] {et.name}
              </option>
            ))}
          </select>
        )}

        {showDateFilter && (
          <>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleChange('startDate', e.target.value)}
              className="input-field"
              placeholder="Start Date"
              id="filter-start-date"
            />
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleChange('endDate', e.target.value)}
              className="input-field"
              placeholder="End Date"
              id="filter-end-date"
            />
          </>
        )}
      </div>
    </div>
  );
};

export default FilterBar;
