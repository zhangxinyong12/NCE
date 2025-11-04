import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar, Dropdown, Space } from 'antd'
import { UserOutlined, SettingOutlined, HistoryOutlined, StarOutlined, HomeOutlined } from '@ant-design/icons'
import { getUserInfo } from '../utils/userInfo'

/**
 * 应用布局组件
 * 提供统一的页面布局，包含用户头像下拉菜单
 */
export function AppLayout({ children }) {
  const navigate = useNavigate()
  const [userInfo, setUserInfo] = useState(getUserInfo())

  // 监听用户信息变化，实时更新
  useEffect(() => {
    const handleStorageChange = () => {
      setUserInfo(getUserInfo())
    }
    window.addEventListener('storage', handleStorageChange)
    // 定期检查用户信息更新（因为同页面内 localStorage 变化不会触发 storage 事件）
    const interval = setInterval(() => {
      setUserInfo(getUserInfo())
    }, 1000)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      clearInterval(interval)
    }
  }, [])

  // 下拉菜单项配置
  const menuItems = [
    {
      key: 'home',
      icon: <HomeOutlined />,
      label: '首页',
      onClick: () => navigate('/'),
    },
    {
      type: 'divider',
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '设置',
      onClick: () => navigate('/settings'),
    },
    {
      key: 'history',
      icon: <HistoryOutlined />,
      label: '学习历史',
      onClick: () => navigate('/history'),
    },
    {
      key: 'favorites',
      icon: <StarOutlined />,
      label: '我的收藏',
      onClick: () => navigate('/favorites'),
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50 relative">
      {/* 用户头像下拉菜单 - 固定在右上角 */}
      <div
        style={{
          position: 'fixed',
          top: 24,
          right: 24,
          zIndex: 1000,
        }}
      >
        <Dropdown
          menu={{ items: menuItems }}
          placement="bottomRight"
          trigger={['click']}
        >
          <Space
            style={{
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '20px',
              background: '#ffffff',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)'
              e.currentTarget.style.transform = 'scale(1.02)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)'
              e.currentTarget.style.transform = 'scale(1)'
            }}
          >
            <Avatar
              src={userInfo.avatar}
              icon={!userInfo.avatar && <UserOutlined />}
              size="default"
              style={{
                background: userInfo.avatar 
                  ? 'transparent' 
                  : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              }}
            />
            <span style={{ fontSize: 14, fontWeight: 500, color: '#1f2937' }}>
              {userInfo.nickname || '学习者'}
            </span>
          </Space>
        </Dropdown>
      </div>

      {/* 页面内容 */}
      {children}
    </div>
  )
}

