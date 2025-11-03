import { useState, useEffect } from 'react'
import { Modal, Form, Radio, Button, Typography } from 'antd'

const { Title, Text } = Typography

function SettingsPanel({
  visible,
  onClose,
  playbackRate,
  onRateChange,
  readMode,
  onReadModeChange,
  autoFollow,
  onAutoFollowChange,
  afterPlay,
  onAfterPlayChange,
}) {
  const [form] = Form.useForm()
  const rates = [0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.25, 2.5]
  const currentRateIndex = rates.indexOf(playbackRate)

  // 当 visible 改变时，更新表单初始值
  useEffect(() => {
    if (visible) {
      form.setFieldsValue({
        playbackRate,
        readMode,
        autoFollow,
        afterPlay,
      })
    }
  }, [visible, playbackRate, readMode, autoFollow, afterPlay, form])

  const handleRateClick = () => {
    const nextIndex = (currentRateIndex + 1) % rates.length
    const newRate = rates[nextIndex]
    onRateChange(newRate)
    form.setFieldValue('playbackRate', newRate)
  }

  const handleReset = () => {
    const defaultValues = {
      playbackRate: 1.0,
      readMode: 'continuous',
      autoFollow: false,
      afterPlay: 'none',
    }
    form.setFieldsValue(defaultValues)
    onRateChange(1.0)
    onReadModeChange('continuous')
    onAutoFollowChange(false)
    onAfterPlayChange('none')
  }

  const handleFinish = () => {
    const values = form.getFieldsValue()
    onRateChange(values.playbackRate)
    onReadModeChange(values.readMode)
    onAutoFollowChange(values.autoFollow)
    onAfterPlayChange(values.afterPlay)
    onClose()
  }

  return (
    <Modal
      title="设置"
      open={visible}
      onCancel={onClose}
      centered
      transitionName=""
      maskTransitionName=""
      footer={[
        <Button key="reset" onClick={handleReset}>
          恢复默认
        </Button>,
        <Button key="done" type="primary" onClick={handleFinish}>
          完成
        </Button>,
      ]}
      width={520}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          playbackRate,
          readMode,
          autoFollow,
          afterPlay,
        }}
        onValuesChange={(changedValues, allValues) => {
          // 实时更新父组件状态
          if (changedValues.playbackRate !== undefined) {
            onRateChange(changedValues.playbackRate)
          }
          if (changedValues.readMode !== undefined) {
            onReadModeChange(changedValues.readMode)
          }
          if (changedValues.autoFollow !== undefined) {
            onAutoFollowChange(changedValues.autoFollow)
          }
          if (changedValues.afterPlay !== undefined) {
            onAfterPlayChange(changedValues.afterPlay)
          }
        }}
        className="settings-form"
      >
        {/* 播放速度 */}
        <Form.Item
          label={
            <div className="settings-label">
              <Title level={5}>播放速度</Title>
              <Text type="secondary">点击切换常用倍速，自动记住你的选择。</Text>
            </div>
          }
          name="playbackRate"
          className="settings-form-item"
        >
          <Button onClick={handleRateClick}>{playbackRate.toFixed(2)}x</Button>
        </Form.Item>

        {/* 阅读模式 */}
        <Form.Item
          label={
            <div className="settings-label">
              <Title level={5}>阅读模式</Title>
              <Text type="secondary">
                连读：自动播放下一句；点读：只播放你点的那一句；听读：遮盖句子纯听力训练；抄写：抄写英文句子并检查错误；默写：根据中文或音频默写句子。
              </Text>
            </div>
          }
          name="readMode"
          className="settings-form-item"
        >
          <Radio.Group optionType="button" buttonStyle="solid">
            <Radio.Button value="continuous">连读</Radio.Button>
            <Radio.Button value="single">点读</Radio.Button>
            <Radio.Button value="listen">听读</Radio.Button>
            <Radio.Button value="copy">抄写</Radio.Button>
            <Radio.Button value="dictation">默写</Radio.Button>
          </Radio.Group>
        </Form.Item>

        {/* 自动跟随 */}
        <Form.Item
          label={
            <div className="settings-label">
              <Title level={5}>自动跟随</Title>
              <Text type="secondary">
                播放时自动滚动定位到当前句子；关闭后不自动滚动。
              </Text>
            </div>
          }
          name="autoFollow"
          className="settings-form-item"
        >
          <Radio.Group optionType="button" buttonStyle="solid">
            <Radio.Button value={true}>跟随</Radio.Button>
            <Radio.Button value={false}>不跟随</Radio.Button>
          </Radio.Group>
        </Form.Item>

        {/* 播完后 */}
        <Form.Item
          label={
            <div className="settings-label">
              <Title level={5}>播完后</Title>
              <Text type="secondary">播放结束后的行为设置。</Text>
            </div>
          }
          name="afterPlay"
          className="settings-form-item"
        >
          <Radio.Group optionType="button" buttonStyle="solid">
            <Radio.Button value="single">单句循环</Radio.Button>
            <Radio.Button value="all">整篇循环</Radio.Button>
            <Radio.Button value="next">自动续集</Radio.Button>
            <Radio.Button value="none">结束播放</Radio.Button>
          </Radio.Group>
        </Form.Item>
      </Form>
    </Modal>
  )
}

export default SettingsPanel

