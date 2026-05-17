**配置，绑定用户信息：**

git config --global user.name "用户名"

git config --global user.email "邮箱"

**创建本地git项目仓库：**

1.clone别人的

git clone 项目地址

2.创建个人的本地仓库

在文件夹里启动git，输入git init

**把文件提交到仓库里：**

第一步：git add 文件名    或   git add .

第二步：git commit   或   git commit -m "备注"

**查看更改节点：**

git log   或   git log --stat(可以看修改了那些文件)

git diff [commit id]来查看具体修改内容(例：git diff 12345abcde)

**返回之前的节点：**

git reset --hard [commit id]   或   git checkout [commit id]

**关于分支：**

查看：git branch

创建：git checkout -b develop

将develop分支合并到master中：

第一步：git add

第二步：git commit -m "备注"

第三步：git checkout master   (注：切换到master分支)

第四步：git merge develop