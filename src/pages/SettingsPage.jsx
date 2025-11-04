import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Card,
  Form,
  InputNumber,
  Input,
  Button,
  Typography,
  Space,
  Radio,
  message,
  Divider,
  Upload,
  Avatar,
} from 'antd'
import {
  LeftOutlined,
  SettingOutlined,
  UserOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import {
  getLearningPlan,
  saveLearningPlan,
  getDefaultPlan,
} from '../utils/learningPlan'
import {
  getUserInfo,
  saveUserInfo,
  imageToBase64,
  getDefaultUserInfo,
} from '../utils/userInfo'
import Footer from '../components/Footer'

const { Title, Text } = Typography

/**
 * 设置页面
 */
function SettingsPage() {
  const navigate = useNavigate()
  const [plan, setPlan] = useState(null)
  const [userInfo, setUserInfo] = useState(getUserInfo())
  const [avatarPreview, setAvatarPreview] = useState(userInfo.avatar)
  const [form] = Form.useForm()
  const [userForm] = Form.useForm()

  useEffect(() => {
    const savedPlan = getLearningPlan()
    setPlan(savedPlan)
    if (savedPlan) {
      form.setFieldsValue(savedPlan)
    } else {
      form.setFieldsValue(getDefaultPlan())
    }

    // 加载用户信息
    const currentUserInfo = getUserInfo()
    setUserInfo(currentUserInfo)
    setAvatarPreview(currentUserInfo.avatar)
    userForm.setFieldsValue({
      nickname: currentUserInfo.nickname || getDefaultUserInfo().nickname,
    })
  }, [form, userForm])

  const handleSave = (values) => {
    const success = saveLearningPlan(values)
    if (success) {
      message.success('设置保存成功！')
      setPlan(values)
    } else {
      message.error('保存失败，请重试')
    }
  }

  const handleUserInfoSave = (values) => {
    const newUserInfo = {
      nickname: values.nickname || getDefaultUserInfo().nickname,
      avatar: avatarPreview || null,
    }
    const success = saveUserInfo(newUserInfo)
    if (success) {
      message.success('个人信息保存成功！')
      setUserInfo(newUserInfo)
      // 触发页面更新
      window.dispatchEvent(new Event('storage'))
    } else {
      message.error('保存失败，请重试')
    }
  }

  const handleAvatarChange = async (info) => {
    // 获取文件对象（优先使用 originFileObj，如果没有则使用 file）
    const file = info.file.originFileObj || info.file
    
    // 如果文件对象存在且是 File 类型
    if (file && file instanceof File) {
      try {
        const base64 = await imageToBase64(file)
        setAvatarPreview(base64)
        message.success('头像上传成功！')
      } catch (e) {
        console.error('头像上传错误:', e)
        message.error('图片上传失败，请重试')
      }
    } else if (info.fileList && info.fileList.length > 0) {
      // 如果 fileList 存在，尝试从列表中获取文件
      const firstFile = info.fileList[0]
      const actualFile = firstFile.originFileObj || firstFile
      if (actualFile && actualFile instanceof File) {
        try {
          const base64 = await imageToBase64(actualFile)
          setAvatarPreview(base64)
          message.success('头像上传成功！')
        } catch (e) {
          console.error('头像上传错误:', e)
          message.error('图片上传失败，请重试')
        }
      }
    }
  }

  const beforeUpload = (file) => {
    // 验证文件类型
    const isImage = file.type.startsWith('image/')
    if (!isImage) {
      message.error('只能上传图片文件！')
      return Upload.LIST_IGNORE // 阻止上传并移除文件
    }
    
    // 验证文件大小
    const isLt2M = file.size / 1024 / 1024 < 2
    if (!isLt2M) {
      message.error('图片大小不能超过 2MB！')
      return Upload.LIST_IGNORE // 阻止上传并移除文件
    }
    
    // 返回 false 阻止自动上传，但保留文件在列表中以便手动处理
    return false
  }

  const handleRemoveAvatar = () => {
    setAvatarPreview(null)
  }

  return (
    <div className="min-h-screen p-4 bg-gray-50">
      <div className="max-w-4xl mx-auto w-full">
        {/* 返回按钮 */}
        <Button
          icon={<LeftOutlined />}
          onClick={() => navigate('/')}
          style={{ marginBottom: 24 }}
        >
          返回首页
        </Button>

        {/* 页面标题 */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={1} style={{ marginBottom: 8, fontSize: 36, fontWeight: 700 }}>
            <SettingOutlined style={{ marginRight: 12 }} />
            设置
          </Title>
          <Text type="secondary" style={{ fontSize: 16 }}>
            管理你的学习计划和偏好设置
          </Text>
        </div>

        {/* 个人信息设置 */}
        <Card
          title="个人信息"
          style={{ marginBottom: 24 }}
        >
          <Form
            form={userForm}
            layout="vertical"
            onFinish={handleUserInfoSave}
            initialValues={{
              nickname: userInfo.nickname || getDefaultUserInfo().nickname,
            }}
          >
            <Form.Item label="头像" name="avatar">
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
                <Avatar
                  size={80}
                  src={avatarPreview}
                  icon={!avatarPreview && <UserOutlined />}
                  style={{
                    background: avatarPreview 
                      ? 'transparent' 
                      : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    fontSize: 40,
                  }}
                />
                <Space>
                  <Upload
                    name="avatar"
                    showUploadList={false}
                    beforeUpload={beforeUpload}
                    onChange={handleAvatarChange}
                    accept="image/*"
                    maxCount={1}
                  >
                    <Button icon={<UploadOutlined />}>上传头像</Button>
                  </Upload>
                  {avatarPreview && (
                    <Button onClick={handleRemoveAvatar}>使用默认头像</Button>
                  )}
                </Space>
              </div>
            </Form.Item>
            <Form.Item
              label="昵称"
              name="nickname"
              rules={[
                { required: true, message: '请输入昵称' },
                { max: 20, message: '昵称不能超过20个字符' },
              ]}
            >
              <Input placeholder="请输入你的昵称" maxLength={20} />
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit">
                保存个人信息
              </Button>
            </Form.Item>
          </Form>
        </Card>

        {/* 学习计划设置 */}
        <Card
          title="学习计划"
          style={{ marginBottom: 24 }}
        >
          <Form
            form={form}
            layout="vertical"
            onFinish={handleSave}
            initialValues={plan || getDefaultPlan()}
          >
            <Form.Item
              label="每天学习几课"
              name="lessonsPerDay"
              rules={[{ required: true, message: '请输入每天学习的课程数量' }]}
            >
              <InputNumber min={1} max={10} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              label="每课听读几次"
              name="listenTimes"
              rules={[{ required: true, message: '请输入每课听读的次数' }]}
            >
              <InputNumber min={1} max={20} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              label="每课抄写几次"
              name="copyTimes"
              rules={[{ required: true, message: '请输入每课抄写的次数' }]}
            >
              <InputNumber min={0} max={20} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              label="每课默写几次"
              name="dictationTimes"
              rules={[{ required: true, message: '请输入每课默写的次数' }]}
            >
              <InputNumber min={0} max={20} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit" size="large">
                保存设置
              </Button>
            </Form.Item>
          </Form>
        </Card>

        {/* 其他设置 */}
        <Card title="其他设置">
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <div>
              <Text strong style={{ fontSize: 14, marginBottom: 8, display: 'block' }}>
                清除数据
              </Text>
              <Text type="secondary" style={{ fontSize: 13, marginBottom: 12, display: 'block' }}>
                清除所有学习数据、收藏和设置，恢复到初始状态
              </Text>
              <Button
                danger
                onClick={() => {
                  if (window.confirm('确定要清除所有数据吗？此操作不可恢复！')) {
                    localStorage.clear()
                    message.success('数据已清除')
                    window.location.reload()
                  }
                }}
              >
                清除所有数据
              </Button>
            </div>
          </Space>
        </Card>

        <Footer />
      </div>
    </div>
  )
}

export default SettingsPage

