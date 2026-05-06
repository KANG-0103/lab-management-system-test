import React, { useEffect, useMemo, useState } from 'react';

const DEFAULT_USERS = [
  { id: 1, username: 'admin', password: '123456', role: 'admin', name: '管理员' },
  { id: 2, username: 'student1', password: '123456', role: 'student', name: '学生一' }
];

const DEFAULT_DEVICES = [
  { id: 1, name: '显微镜', quantity: 5, status: 'available', location: '生物实验室 A101' },
  { id: 2, name: '离心机', quantity: 2, status: 'available', location: '化学实验室 B203' },
  { id: 3, name: '电子天平', quantity: 3, status: 'available', location: '分析实验室 C305' },
  { id: 4, name: 'PCR 仪', quantity: 1, status: 'maintenance', location: '分子实验室 D401' }
];

function getStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function setStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function statusText(status) {
  const map = {
    available: '可用',
    maintenance: '维修中',
    disabled: '停用'
  };
  return map[status] || status;
}

function bookingStatusText(status) {
  const map = {
    pending: '待审批',
    approved: '已通过',
    rejected: '已拒绝'
  };
  return map[status] || status;
}

function statusClass(status) {
  return `badge badge-${status}`;
}

function isTimeOverlap(newStart, newEnd, oldStart, oldEnd) {
  return new Date(newStart) < new Date(oldEnd) && new Date(newEnd) > new Date(oldStart);
}

function formatTime(value) {
  if (!value) return '-';
  return value.replace('T', ' ');
}

function App() {
  const [users] = useState(() => getStorage('lab_users', DEFAULT_USERS));
  const [devices, setDevices] = useState(() => getStorage('lab_devices', DEFAULT_DEVICES));
  const [bookings, setBookings] = useState(() => getStorage('lab_bookings', []));
  const [currentUser, setCurrentUser] = useState(() => getStorage('lab_current_user', null));
  const [page, setPage] = useState('devices');
  const [notice, setNotice] = useState('');

  useEffect(() => setStorage('lab_users', users), [users]);
  useEffect(() => setStorage('lab_devices', devices), [devices]);
  useEffect(() => setStorage('lab_bookings', bookings), [bookings]);
  useEffect(() => {
    if (currentUser) setStorage('lab_current_user', currentUser);
    else localStorage.removeItem('lab_current_user');
  }, [currentUser]);

  const logout = () => {
    setCurrentUser(null);
    setPage('devices');
    setNotice('已退出登录');
  };

  const resetDemoData = () => {
    if (!window.confirm('确定要恢复演示数据吗？当前设备和预约记录会被重置。')) return;
    setDevices(DEFAULT_DEVICES);
    setBookings([]);
    setNotice('演示数据已恢复');
  };

  if (!currentUser) {
    return <LoginPage users={users} onLogin={setCurrentUser} notice={notice} setNotice={setNotice} />;
  }

  return (
    <div className="app-shell">
      <style>{styles}</style>

      <aside className="sidebar">
        <div>
          <div className="logo">Lab</div>
          <h1>实验室管理系统</h1>
          <p className="subtitle">纯前端 React + localStorage 版本</p>
        </div>

        <nav>
          <button className={page === 'devices' ? 'active' : ''} onClick={() => setPage('devices')}>设备展示</button>
          {currentUser.role === 'student' && (
            <button className={page === 'booking' ? 'active' : ''} onClick={() => setPage('booking')}>设备预约</button>
          )}
          {currentUser.role === 'admin' && (
            <>
              <button className={page === 'approval' ? 'active' : ''} onClick={() => setPage('approval')}>预约审批</button>
              <button className={page === 'deviceManage' ? 'active' : ''} onClick={() => setPage('deviceManage')}>设备管理</button>
            </>
          )}
        </nav>

        <div className="user-card">
          <p>当前用户</p>
          <strong>{currentUser.name}</strong>
          <span>{currentUser.role === 'admin' ? '管理员账号' : '学生账号'}</span>
          <button className="ghost-btn" onClick={logout}>退出登录</button>
          <button className="ghost-btn danger" onClick={resetDemoData}>恢复演示数据</button>
        </div>
      </aside>

      <main className="main">
        {notice && <div className="notice">{notice}</div>}
        {page === 'devices' && <DeviceList devices={devices} bookings={bookings} />}
        {page === 'booking' && (
          <BookingPage
            devices={devices}
            bookings={bookings}
            setBookings={setBookings}
            currentUser={currentUser}
            setNotice={setNotice}
          />
        )}
        {page === 'approval' && (
          <ApprovalPage
            devices={devices}
            users={users}
            bookings={bookings}
            setBookings={setBookings}
            setNotice={setNotice}
          />
        )}
        {page === 'deviceManage' && (
          <DeviceManagePage
            devices={devices}
            bookings={bookings}
            setDevices={setDevices}
            setNotice={setNotice}
          />
        )}
      </main>
    </div>
  );
}

function LoginPage({ users, onLogin, notice, setNotice }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState('');

  const login = (e) => {
    e.preventDefault();
    const user = users.find(item => item.username === username && item.password === password);

    if (!user) {
      setError('用户名或密码错误');
      return;
    }

    setError('');
    setNotice('登录成功');
    onLogin({ id: user.id, username: user.username, role: user.role, name: user.name });
  };

  return (
    <div className="login-page">
      <style>{styles}</style>
      <div className="login-card">
        <div className="logo center">Lab</div>
        <h1>实验室管理系统</h1>
        <p>课程设计演示版 · React 纯前端实现</p>

        {notice && <div className="notice small">{notice}</div>}

        <form onSubmit={login}>
          <label>用户名</label>
          <input value={username} onChange={e => setUsername(e.target.value)} placeholder="请输入用户名" />

          <label>密码</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="请输入密码" />

          {error && <div className="error">{error}</div>}

          <button className="primary-btn" type="submit">登录系统</button>
        </form>

        <div className="demo-accounts">
          <div onClick={() => { setUsername('admin'); setPassword('123456'); }}>
            <strong>管理员</strong>
            <span>admin / 123456</span>
          </div>
          <div onClick={() => { setUsername('student1'); setPassword('123456'); }}>
            <strong>学生</strong>
            <span>student1 / 123456</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function DeviceList({ devices, bookings }) {
  const deviceRows = useMemo(() => {
    return devices.map(device => {
      const activeBookings = bookings.filter(item => item.deviceId === device.id && ['pending', 'approved'].includes(item.status));
      return { ...device, activeBookingCount: activeBookings.length };
    });
  }, [devices, bookings]);

  return (
    <section>
      <div className="section-header">
        <div>
          <h2>设备展示</h2>
          <p>展示实验室设备的数量、状态、地点和当前预约情况。</p>
        </div>
      </div>

      <div className="card-grid">
        {deviceRows.map(device => (
          <article className="device-card" key={device.id}>
            <div className="card-top">
              <h3>{device.name}</h3>
              <span className={statusClass(device.status)}>{statusText(device.status)}</span>
            </div>
            <p className="muted">{device.location}</p>
            <div className="stats">
              <div><strong>{device.quantity}</strong><span>设备总数</span></div>
              <div><strong>{device.activeBookingCount}</strong><span>当前有效预约</span></div>
              <div><strong>{Math.max(device.quantity - device.activeBookingCount, 0)}</strong><span>剩余参考数量</span></div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function BookingPage({ devices, bookings, setBookings, currentUser, setNotice }) {
  const availableDevices = devices.filter(device => device.status === 'available');
  const [form, setForm] = useState({ deviceId: '', startTime: '', endTime: '' });
  const myBookings = bookings.filter(item => item.userId === currentUser.id);

  const updateForm = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const submitBooking = (e) => {
    e.preventDefault();

    if (!form.deviceId || !form.startTime || !form.endTime) {
      setNotice('请选择设备、开始时间和结束时间');
      return;
    }

    if (new Date(form.startTime) >= new Date(form.endTime)) {
      setNotice('结束时间必须晚于开始时间');
      return;
    }

    const deviceId = Number(form.deviceId);
    const device = devices.find(item => item.id === deviceId);

    if (!device) {
      setNotice('设备不存在');
      return;
    }

    if (device.status !== 'available') {
      setNotice('该设备当前不可预约');
      return;
    }

    const overlappingBookings = bookings.filter(item => {
      return item.deviceId === deviceId
        && ['pending', 'approved'].includes(item.status)
        && isTimeOverlap(form.startTime, form.endTime, item.startTime, item.endTime);
    });

    if (overlappingBookings.length >= device.quantity) {
      setNotice(`该设备在所选时间段已被预约满，设备总数量为 ${device.quantity}`);
      return;
    }

    const newBooking = {
      id: Date.now(),
      userId: currentUser.id,
      username: currentUser.username,
      deviceId,
      deviceName: device.name,
      startTime: form.startTime,
      endTime: form.endTime,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    setBookings([newBooking, ...bookings]);
    setForm({ deviceId: '', startTime: '', endTime: '' });
    setNotice(`预约提交成功，等待管理员审批。该时段剩余数量：${device.quantity - overlappingBookings.length - 1}`);
  };

  return (
    <section>
      <div className="section-header">
        <div>
          <h2>设备预约</h2>
          <p>学生可选择可用设备和时间段提交预约申请。</p>
        </div>
      </div>

      <div className="two-column">
        <form className="panel" onSubmit={submitBooking}>
          <h3>提交预约</h3>

          <label>选择设备</label>
          <select value={form.deviceId} onChange={e => updateForm('deviceId', e.target.value)}>
            <option value="">请选择设备</option>
            {availableDevices.map(device => (
              <option key={device.id} value={device.id}>{device.name}，总数量：{device.quantity}</option>
            ))}
          </select>

          <label>开始时间</label>
          <input type="datetime-local" value={form.startTime} onChange={e => updateForm('startTime', e.target.value)} />

          <label>结束时间</label>
          <input type="datetime-local" value={form.endTime} onChange={e => updateForm('endTime', e.target.value)} />

          <button className="primary-btn" type="submit">提交预约</button>
        </form>

        <div className="panel">
          <h3>预约规则</h3>
          <ul className="rule-list">
            <li>只允许预约状态为“可用”的设备。</li>
            <li>结束时间必须晚于开始时间。</li>
            <li>同一时间段的有效预约数量不能超过设备总数量。</li>
            <li>待审批和已通过预约都会暂时占用设备名额。</li>
          </ul>
        </div>
      </div>

      <BookingTable title="我的预约记录" bookings={myBookings} />
    </section>
  );
}

function ApprovalPage({ devices, users, bookings, setBookings, setNotice }) {
  const approve = (bookingId) => {
    const booking = bookings.find(item => item.id === bookingId);
    if (!booking) return;

    const device = devices.find(item => item.id === booking.deviceId);
    if (!device) {
      setNotice('设备不存在，无法审批');
      return;
    }

    if (device.status !== 'available') {
      setNotice('该设备当前不可用，无法审批通过');
      return;
    }

    const approvedOverlaps = bookings.filter(item => {
      return item.id !== bookingId
        && item.deviceId === booking.deviceId
        && item.status === 'approved'
        && isTimeOverlap(booking.startTime, booking.endTime, item.startTime, item.endTime);
    });

    if (approvedOverlaps.length >= device.quantity) {
      setNotice(`该设备在此时间段已审批满，设备总数量为 ${device.quantity}`);
      return;
    }

    setBookings(bookings.map(item => item.id === bookingId ? { ...item, status: 'approved' } : item));
    setNotice('已同意该预约');
  };

  const reject = (bookingId) => {
    setBookings(bookings.map(item => item.id === bookingId ? { ...item, status: 'rejected' } : item));
    setNotice('已拒绝该预约');
  };

  const rows = bookings.map(booking => {
    const user = users.find(item => item.id === booking.userId);
    return { ...booking, studentName: user?.name || booking.username };
  });

  return (
    <section>
      <div className="section-header">
        <div>
          <h2>预约审批</h2>
          <p>管理员可查看所有预约申请，并进行同意或拒绝操作。</p>
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>学生</th>
              <th>设备</th>
              <th>开始时间</th>
              <th>结束时间</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan="6" className="empty">暂无预约记录</td></tr>
            ) : rows.map(item => (
              <tr key={item.id}>
                <td>{item.studentName}</td>
                <td>{item.deviceName}</td>
                <td>{formatTime(item.startTime)}</td>
                <td>{formatTime(item.endTime)}</td>
                <td><span className={statusClass(item.status)}>{bookingStatusText(item.status)}</span></td>
                <td>
                  {item.status === 'pending' ? (
                    <div className="actions">
                      <button className="small-btn" onClick={() => approve(item.id)}>同意</button>
                      <button className="small-btn danger" onClick={() => reject(item.id)}>拒绝</button>
                    </div>
                  ) : <span className="muted">已处理</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function DeviceManagePage({ devices, bookings, setDevices, setNotice }) {
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', quantity: 1, status: 'available', location: '' });

  const updateForm = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const resetForm = () => {
    setEditingId(null);
    setForm({ name: '', quantity: 1, status: 'available', location: '' });
  };

  const submitDevice = (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      setNotice('请填写设备名称');
      return;
    }

    const quantity = Number(form.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setNotice('设备数量必须是大于 0 的整数');
      return;
    }

    if (editingId) {
      setDevices(devices.map(item => item.id === editingId ? { ...item, ...form, quantity } : item));
      setNotice('设备信息已修改');
    } else {
      const newDevice = {
        id: Date.now(),
        name: form.name.trim(),
        quantity,
        status: form.status,
        location: form.location.trim() || '未填写'
      };
      setDevices([newDevice, ...devices]);
      setNotice('设备已添加');
    }

    resetForm();
  };

  const editDevice = (device) => {
    setEditingId(device.id);
    setForm({ name: device.name, quantity: device.quantity, status: device.status, location: device.location });
  };

  const deleteDevice = (deviceId) => {
    const used = bookings.some(item => item.deviceId === deviceId);
    if (used) {
      setNotice('该设备已有预约记录，不能删除。可以将状态改为停用。');
      return;
    }

    if (!window.confirm('确定要删除该设备吗？')) return;
    setDevices(devices.filter(item => item.id !== deviceId));
    setNotice('设备已删除');
  };

  return (
    <section>
      <div className="section-header">
        <div>
          <h2>设备管理</h2>
          <p>管理员可添加、修改、删除设备，并维护设备状态。</p>
        </div>
      </div>

      <div className="two-column">
        <form className="panel" onSubmit={submitDevice}>
          <h3>{editingId ? '修改设备' : '添加设备'}</h3>

          <label>设备名称</label>
          <input value={form.name} onChange={e => updateForm('name', e.target.value)} placeholder="例如：显微镜" />

          <label>设备数量</label>
          <input type="number" min="1" value={form.quantity} onChange={e => updateForm('quantity', e.target.value)} />

          <label>设备状态</label>
          <select value={form.status} onChange={e => updateForm('status', e.target.value)}>
            <option value="available">可用</option>
            <option value="maintenance">维修中</option>
            <option value="disabled">停用</option>
          </select>

          <label>设备位置</label>
          <input value={form.location} onChange={e => updateForm('location', e.target.value)} placeholder="例如：A101 实验室" />

          <div className="actions">
            <button className="primary-btn" type="submit">{editingId ? '保存修改' : '添加设备'}</button>
            {editingId && <button className="ghost-btn dark" type="button" onClick={resetForm}>取消</button>}
          </div>
        </form>

        <div className="panel">
          <h3>管理说明</h3>
          <ul className="rule-list">
            <li>可用设备会显示在学生预约页面。</li>
            <li>维修中和停用设备不可被学生预约。</li>
            <li>已有预约记录的设备不建议删除，可改为停用。</li>
            <li>设备数量会影响同一时间段最大预约人数。</li>
          </ul>
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>设备名称</th>
              <th>数量</th>
              <th>状态</th>
              <th>位置</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {devices.map(device => (
              <tr key={device.id}>
                <td>{device.name}</td>
                <td>{device.quantity}</td>
                <td><span className={statusClass(device.status)}>{statusText(device.status)}</span></td>
                <td>{device.location}</td>
                <td>
                  <div className="actions">
                    <button className="small-btn" onClick={() => editDevice(device)}>修改</button>
                    <button className="small-btn danger" onClick={() => deleteDevice(device.id)}>删除</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function BookingTable({ title, bookings }) {
  return (
    <div className="table-card">
      <h3>{title}</h3>
      <table>
        <thead>
          <tr>
            <th>设备</th>
            <th>开始时间</th>
            <th>结束时间</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {bookings.length === 0 ? (
            <tr><td colSpan="4" className="empty">暂无预约记录</td></tr>
          ) : bookings.map(item => (
            <tr key={item.id}>
              <td>{item.deviceName}</td>
              <td>{formatTime(item.startTime)}</td>
              <td>{formatTime(item.endTime)}</td>
              <td><span className={statusClass(item.status)}>{bookingStatusText(item.status)}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const styles = `
* { box-sizing: border-box; }
body { margin: 0; font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif; background: #f4f7fb; color: #172033; }
button, input, select { font: inherit; }
button { cursor: pointer; border: none; }
.login-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; background: linear-gradient(135deg, #e6f0ff, #f8fbff); }
.login-card { width: min(440px, 100%); background: white; border-radius: 28px; padding: 34px; box-shadow: 0 24px 80px rgba(36, 71, 115, .16); }
.login-card h1 { margin: 14px 0 6px; text-align: center; }
.login-card p { margin: 0 0 24px; color: #64748b; text-align: center; }
.logo { width: 54px; height: 54px; border-radius: 18px; display: grid; place-items: center; background: linear-gradient(135deg, #2563eb, #38bdf8); color: white; font-weight: 800; letter-spacing: .5px; }
.logo.center { margin: 0 auto; }
form label { display: block; margin: 14px 0 8px; color: #475569; font-weight: 600; }
input, select { width: 100%; border: 1px solid #d9e2ef; background: #fbfdff; border-radius: 14px; padding: 12px 14px; outline: none; transition: .2s; }
input:focus, select:focus { border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37, 99, 235, .1); }
.primary-btn { width: 100%; margin-top: 18px; padding: 13px 18px; border-radius: 14px; background: #2563eb; color: white; font-weight: 700; box-shadow: 0 10px 24px rgba(37, 99, 235, .26); }
.primary-btn:hover { background: #1d4ed8; }
.demo-accounts { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 22px; }
.demo-accounts div { padding: 14px; border-radius: 16px; background: #f1f5f9; cursor: pointer; }
.demo-accounts strong, .demo-accounts span { display: block; }
.demo-accounts span { margin-top: 5px; color: #64748b; font-size: 13px; }
.error { margin-top: 12px; color: #dc2626; font-weight: 600; }
.notice { margin-bottom: 18px; padding: 13px 16px; border-radius: 16px; background: #ecfeff; color: #0e7490; border: 1px solid #a5f3fc; }
.notice.small { margin: 0 0 16px; }
.app-shell { min-height: 100vh; display: grid; grid-template-columns: 280px 1fr; }
.sidebar { position: sticky; top: 0; height: 100vh; padding: 28px; background: #0f172a; color: white; display: flex; flex-direction: column; justify-content: space-between; }
.sidebar h1 { margin: 16px 0 6px; font-size: 24px; }
.subtitle { margin: 0; color: #94a3b8; line-height: 1.6; }
nav { display: grid; gap: 10px; margin: 34px 0; }
nav button { text-align: left; padding: 13px 15px; border-radius: 14px; background: rgba(255,255,255,.06); color: #dbeafe; }
nav button.active, nav button:hover { background: #2563eb; color: white; }
.user-card { padding: 18px; border-radius: 22px; background: rgba(255,255,255,.08); }
.user-card p { margin: 0 0 8px; color: #94a3b8; }
.user-card strong, .user-card span { display: block; }
.user-card span { color: #bfdbfe; margin-top: 4px; }
.ghost-btn { width: 100%; margin-top: 12px; padding: 11px 14px; border-radius: 12px; color: white; background: rgba(255,255,255,.1); }
.ghost-btn:hover { background: rgba(255,255,255,.18); }
.ghost-btn.danger { color: #fecaca; }
.ghost-btn.dark { width: auto; color: #334155; background: #e2e8f0; }
.main { padding: 34px; overflow-x: auto; }
.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 22px; }
.section-header h2 { margin: 0 0 8px; font-size: 30px; }
.section-header p { margin: 0; color: #64748b; }
.card-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; }
.device-card, .panel, .table-card { background: white; border: 1px solid #e2e8f0; border-radius: 24px; padding: 22px; box-shadow: 0 12px 30px rgba(15, 23, 42, .06); }
.card-top { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
.card-top h3, .panel h3, .table-card h3 { margin: 0 0 12px; }
.muted { color: #64748b; }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 20px; }
.stats div { padding: 12px; border-radius: 16px; background: #f8fafc; }
.stats strong { display: block; font-size: 22px; }
.stats span { color: #64748b; font-size: 12px; }
.badge { display: inline-flex; padding: 6px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; white-space: nowrap; }
.badge-available, .badge-approved { color: #047857; background: #d1fae5; }
.badge-maintenance, .badge-pending { color: #b45309; background: #fef3c7; }
.badge-disabled, .badge-rejected { color: #b91c1c; background: #fee2e2; }
.two-column { display: grid; grid-template-columns: 1.1fr .9fr; gap: 18px; margin-bottom: 22px; }
.rule-list { margin: 0; padding-left: 20px; color: #475569; line-height: 1.9; }
.table-card { margin-top: 20px; overflow-x: auto; }
table { width: 100%; border-collapse: collapse; min-width: 720px; }
th, td { padding: 14px 12px; text-align: left; border-bottom: 1px solid #e2e8f0; }
th { color: #475569; background: #f8fafc; font-size: 14px; }
.empty { text-align: center; color: #94a3b8; padding: 34px; }
.actions { display: flex; gap: 8px; align-items: center; }
.small-btn { padding: 8px 12px; border-radius: 10px; background: #e0ecff; color: #1d4ed8; font-weight: 700; }
.small-btn.danger { background: #fee2e2; color: #b91c1c; }
@media (max-width: 860px) {
  .app-shell { grid-template-columns: 1fr; }
  .sidebar { position: static; height: auto; }
  .two-column { grid-template-columns: 1fr; }
  .main { padding: 20px; }
}
`;

export default App;
