'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Select } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Users, UserPlus, ShieldAlert, CheckCircle2, AlertCircle } from 'lucide-react';

export default function StaffTeamManagementPage() {
  const [staff, setStaff] = useState([]);
  const [roles, setRoles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [maxRules, setMaxRules] = useState({
    'Software Team': 2,
    'Admin Office': 1,
    'Accountant': 1,
  });

  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form State
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [roleId, setRoleId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchStaffData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/staff/manage');
      const data = await res.json();

      if (data.error) {
        setErrorMsg(data.error);
      } else {
        setStaff(data.staff || []);
        setRoles(data.roles || []);
        setDepartments(data.departments || []);
        if (data.maxStaffRules) setMaxRules(data.maxStaffRules);
        if (data.roles?.length > 0 && !roleId) {
          setRoleId(data.roles[0].id);
        }
      }
    } catch (err) {
      setErrorMsg('Failed to load staff accounts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffData();
  }, []);

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSaving(true);

    try {
      const res = await fetch('/api/staff/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim(),
          roleId,
          departmentId: departmentId || null,
          password: password || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        setErrorMsg(data.error || 'Failed to assign staff account');
      } else {
        setSuccessMsg('Staff member assigned successfully.');
        setModalOpen(false);
        setEmail('');
        setName('');
        setPassword('');
        await fetchStaffData();
      }
    } catch (err) {
      setErrorMsg('Network error while assigning staff');
    } finally {
      setSaving(false);
    }
  };

  // Calculate current counts
  const softwareTeamCount = staff.filter((s) => s.roles?.name === 'Software Team').length;
  const adminOfficeCount = staff.filter((s) => s.roles?.name === 'Admin Office').length;
  const accountantCount = staff.filter((s) => s.roles?.name === 'Accountant').length;
  const totalStaffCount = staff.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#343A40] tracking-tight flex items-center">
            <Users className="w-5 h-5 mr-2 text-[#343A40]" />
            Staff Accounts Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Strict allocation: exactly 4 authorized staff accounts (2 Software Team, 1 Admin Office, 1 Accountant)
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setErrorMsg('');
            setModalOpen(true);
          }}
          disabled={totalStaffCount >= 4}
        >
          <UserPlus className="w-4 h-4 mr-1.5" /> Provision Staff Account
        </Button>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center">
          <CheckCircle2 className="w-4 h-4 mr-2" />
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
          <AlertCircle className="w-4 h-4 mr-2" />
          {errorMsg}
        </div>
      )}

      {/* Quota Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Software Team</span>
              <Badge variant={softwareTeamCount >= 2 ? 'default' : 'primary'}>
                {softwareTeamCount} / 2 Slots
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Handles personal detail corrections, verification of marks and certificates.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Admin Office</span>
              <Badge variant={adminOfficeCount >= 1 ? 'default' : 'primary'}>
                {adminOfficeCount} / 1 Slot
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Oversees central triage, case assignment, audit logs, and system governance.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Accountant</span>
              <Badge variant={accountantCount >= 1 ? 'default' : 'primary'}>
                {accountantCount} / 1 Slot
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Handles payment reconciliation, fee disputes, duplicate transactions, and refund audits.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Staff Member Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm">Active College Staff Accounts</CardTitle>
          <span className="text-xs text-slate-500">{staff.length} / 4 accounts configured</span>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading staff records...</div>
          ) : staff.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 space-y-2">
              <ShieldAlert className="w-8 h-8 mx-auto text-slate-400" />
              <p className="font-semibold text-slate-700">No staff accounts provisioned yet</p>
              <p>Click "Provision Staff Account" above to add the initial staff members.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F3F5F8] text-slate-600 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Email Address</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Created Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[#343A40]">
                  {staff.map((member) => (
                    <tr key={member.id} className="hover:bg-[#F3F5F8] transition-colors">
                      <td className="py-3 px-4 font-semibold text-[#343A40]">{member.name}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{member.email}</td>
                      <td className="py-3 px-4">
                        <Badge variant="primary">{member.roles?.name}</Badge>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {member.departments?.name || 'Central Administration'}
                      </td>
                      <td className="py-3 px-4">
                        {member.is_active ? (
                          <span className="text-emerald-700 font-medium inline-flex items-center">
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Active
                          </span>
                        ) : (
                          <span className="text-slate-400">Inactive</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {new Date(member.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Provision Staff Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Provision Authorized Staff Account"
      >
        <form onSubmit={handleSaveStaff} className="space-y-4 text-xs">
          <Input
            label="Staff Member Full Name"
            id="staffName"
            required
            placeholder="e.g. John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Input
            label="Staff Email Address"
            id="staffEmail"
            type="email"
            required
            placeholder="staff@college.edu or gmail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Select
            label="Assigned Staff Role"
            id="staffRole"
            required
            value={roleId}
            onChange={(e) => setRoleId(e.target.value)}
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>

          <Select
            label="Assigned Department"
            id="staffDept"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
          >
            <option value="">-- Select Department --</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>

          <Input
            label="Initial Account Password"
            id="staffPassword"
            type="password"
            placeholder="Min 6 characters (for newly created user)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            helperText="If the user already registered as an applicant, their account will be upgraded to staff without changing password."
          />

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Provisioning...' : 'Confirm Account Provision'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

