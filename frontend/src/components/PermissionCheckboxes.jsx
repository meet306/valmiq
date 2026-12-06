const GROUP_LABELS = {
  EMPLOYEE: 'Employee Management',
  SUB_ADMIN: 'Sub Admin Management',
  DEPARTMENT: 'Department Management',
  REPORTS: 'Reports',
  ASSESSMENT: 'Assessment',
  TRAINING: 'Training',
  ORGANIZATION: 'Organization',
};

export default function PermissionCheckboxes({
  groups,
  assignablePermissions,
  selectedPermissions,
  onChange,
  disabled = false,
}) {
  const assignableSet = new Set(assignablePermissions || []);
  const selectedSet = new Set(selectedPermissions || []);

  const toggleOne = (permName) => {
    if (!assignableSet.has(permName) || disabled) return;
    const next = new Set(selectedSet);
    if (next.has(permName)) {
      next.delete(permName);
    } else {
      next.add(permName);
    }
    onChange(Array.from(next).sort());
  };

  const toggleGroup = (groupItems) => {
    if (disabled) return;
    const allowedInGroup = groupItems
      .map((item) => item.permission_name)
      .filter((name) => assignableSet.has(name));
    if (allowedInGroup.length === 0) return;

    const allChecked = allowedInGroup.every((name) => selectedSet.has(name));
    const next = new Set(selectedSet);
    for (const name of allowedInGroup) {
      if (allChecked) {
        next.delete(name);
      } else {
        next.add(name);
      }
    }
    onChange(Array.from(next).sort());
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {groups.map((grp) => {
        const allowedInGroup = grp.permissions.filter((p) =>
          assignableSet.has(p.permission_name)
        );
        const allChecked =
          allowedInGroup.length > 0 &&
          allowedInGroup.every((p) => selectedSet.has(p.permission_name));

        return (
          <div
            key={grp.group}
            className="rounded-lg border border-slate-200 bg-white p-4"
          >
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="text-sm font-semibold text-slate-900">
                {GROUP_LABELS[grp.group] || grp.group}
              </h4>
              {allowedInGroup.length > 0 && !disabled && (
                <button
                  type="button"
                  onClick={() => toggleGroup(grp.permissions)}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  {allChecked ? 'Clear' : 'Select all'}
                </button>
              )}
            </div>
            <div className="space-y-2.5">
              {grp.permissions.map((perm) => {
                const isAllowed = assignableSet.has(perm.permission_name);
                const checked = selectedSet.has(perm.permission_name);

                return (
                  <label
                    key={perm.permission_name}
                    className={`flex items-start gap-2.5 text-sm ${
                      isAllowed && !disabled
                        ? 'cursor-pointer text-slate-700'
                        : 'cursor-not-allowed text-slate-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!isAllowed || disabled}
                      onChange={() => toggleOne(perm.permission_name)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50"
                    />
                    <div>
                      <div className="font-medium leading-snug">
                        {perm.permission_name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {perm.description}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
