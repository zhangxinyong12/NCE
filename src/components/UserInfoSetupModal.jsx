import { useState } from 'react'
import {
  Modal,
  Form,
  Input,
  Upload,
  Button,
  Typography,
  Space,
  Avatar,
  message,
} from 'antd'
import { UserOutlined, UploadOutlined } from '@ant-design/icons'
import { getUserInfo, saveUserInfo, imageToBase64, getDefaultUserInfo } from '../utils/userInfo'

const { Text } = Typography

/**
 * 首次设置用户信息弹窗组件
 */
export function UserInfoSetupModal({ visible, onComplete }) {
  const [form] = Form.useForm()
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleFinish = async (values) => {
    setLoading(true)
    try {
      const userInfo = {
        nickname: values.nickname || getDefaultUserInfo().nickname,
        avatar: avatarPreview || null,
      }
      const success = saveUserInfo(userInfo)
      if (success) {
        message.success('设置成功！')
        onComplete()
      } else {
        message.error('保存失败，请重试')
      }
    } catch (e) {
      message.error('保存失败，请重试')
    } finally {
      setLoading(false)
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

  return (
    <Modal
      title="设置个人信息"
      open={visible}
      closable={false}
      maskClosable={false}
      footer={null}
      width={500}
      centered
    >
      <div style={{ padding: '20px 0' }}>
        <Text type="secondary" style={{ fontSize: 14, marginBottom: 24, display: 'block' }}>
          欢迎使用 NCE Flow！请设置你的头像和昵称，让我们更好地认识你。
        </Text>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
          initialValues={{
            nickname: getDefaultUserInfo().nickname,
          }}
        >
          <Form.Item label="头像" name="avatar">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
              <Avatar
                size={80}
                src={avatarPreview}
                icon={!avatarPreview && <UserOutlined />}
                style={{
                  background: avatarPreview ? 'transparent' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  fontSize: 40,
                }}
              />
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
            <Button type="primary" htmlType="submit" block size="large" loading={loading}>
              开始学习
            </Button>
          </Form.Item>
        </Form>
      </div>
    </Modal>
  )
}

